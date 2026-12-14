import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, interceptMailtoDrafts } from "./helpers";

const EMAIL = "steve@defendresolutions.com";

test.describe("contact without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps direct email available and the draft inactive", async ({ page }) => {
    await page.goto("/contact");

    const email = page.getByRole("link", { name: "Email Steve" });
    await expect(email).toBeVisible();
    await expect(email).toHaveAttribute("href", `mailto:${EMAIL}`);
    await expect(page.locator("form :is(input, select, textarea):disabled")).toHaveCount(5);
    await expect(page.locator("form [name]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Prepare email draft" })).toBeDisabled();

    const copy = page.getByRole("button", { name: "Copy email" });
    await expect(copy).toBeDisabled();
    const background = await copy.evaluate((button) => getComputedStyle(button).backgroundColor);
    await copy.hover({ force: true });
    expect(await copy.evaluate((button) => button.matches(":hover"))).toBe(true);
    await expect(copy).toHaveCSS("translate", "none");
    await expect(copy).toHaveCSS("transform", "none");
    await expect(copy).toHaveCSS("background-color", background);
    await expect(copy).toHaveCSS("opacity", "0.6");
  });
});

for (const [width, height] of [[390, 844], [768, 1024], [1280, 800]]) {
  test(`contact controls keep their server layout through hydration at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const scripts = Promise.withResolvers<void>();
    await page.route("**/_next/static/**/*.js*", async (route) => {
      await scripts.promise;
      await route.continue();
    });

    const copy = page.getByRole("button", { name: "Copy email" });
    const form = page.locator("form");
    const layout = () => Promise.all([copy.boundingBox(), form.boundingBox()]);
    let before;
    try {
      await page.goto("/contact", { waitUntil: "commit" });
      await page.locator("footer").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect(form).toBeVisible();
      await expect(copy).toBeVisible();
      await expect(copy).toBeDisabled();
      await expect(form.locator(":is(input, select, textarea):disabled")).toHaveCount(5);
      before = await layout();
    } finally {
      scripts.resolve();
    }

    await expect(copy).toBeEnabled();
    await expect(form.getByRole("button")).toBeEnabled();
    await expect(form.locator(":is(input, select, textarea):enabled")).toHaveCount(5);
    expect(await layout()).toEqual(before);

    // Read buffered shifts through the first painted frames after hydration.
    const shifts = await page.evaluate(async () => {
      const entries: PerformanceEntry[] = [];
      const observer = new PerformanceObserver((list) => entries.push(...list.getEntries()));
      observer.observe({ type: "layout-shift", buffered: true });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      entries.push(...observer.takeRecords());
      observer.disconnect();
      return entries.length;
    });
    expect(shifts).toBe(0);

    const name = page.getByLabel("Your name");
    await name.fill("Ada Lovelace");
    await page.getByLabel("Email address").fill("ada@example.test");
    await expect(name).toHaveValue("Ada Lovelace");
    await expect(page).toHaveURL(/\/contact$/);
  });
}

test.describe("contact form", () => {
  test.beforeEach(async ({ context, page }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await interceptMailtoDrafts(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/contact");
  });

  test("shows required-field validation and copies the contact email", async ({ page }) => {
    await expect(page.getByText("Opens a draft in your email app. You review and send it.")).toBeVisible();
    await expect(page.getByText(/mailto:/i)).toHaveCount(0);
    await expect(page.getByLabel("Your name")).toHaveCSS("font-size", "16px");

    await page.getByRole("button", { name: "Prepare email draft" }).click();

    await expect(page.getByText("Check the highlighted fields and try again.", { exact: true })).toBeVisible();
    for (const label of ["Your name", "Email address", "Project type", "Budget range", "Message"]) {
      await expect(page.getByLabel(label)).toHaveAttribute("aria-invalid", "true");
    }

    const copy = page.getByRole("button", { name: "Copy email" });
    await expect(copy).toBeEnabled();
    await expect(copy).toHaveCSS("opacity", "1");
    const background = await copy.evaluate((button) => getComputedStyle(button).backgroundColor);
    await copy.hover();
    await expect(copy).toHaveCSS("translate", "0px -4px");
    await expect(copy).not.toHaveCSS("background-color", background);
    await copy.click();
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    await expect(page.getByText(`${EMAIL} copied to clipboard.`, { exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
    await expectNoHorizontalOverflow(page);
  });

  test("rejects a malformed reply domain before opening a draft", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("button", { name: "Decline" }).click();
    await page.getByLabel("Your name").fill("Demo");
    const email = page.getByLabel("Email address");
    await email.fill("demo@example..com");
    await page.getByLabel("Project type").selectOption("new-website");
    await page.getByLabel("Budget range").selectOption("5k-10k");
    await page.getByLabel("Message").fill("Testing & checking a draft.");
    await page.getByRole("button", { name: "Prepare email draft" }).click();
    await page.locator("form").evaluate((form) => form.scrollIntoView({ block: "start" }));

    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAccessibleDescription(/Enter a valid email address/);
    expect(await page.evaluate(() =>
      (window as Window & { __interceptedMailtoHrefs?: string[] }).__interceptedMailtoHrefs,
    )).toEqual([]);
  });

  test("opens an encoded mailto draft without sending email", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    await page.getByLabel("Your name").fill("Ada Lovelace");
    await page.getByLabel("Email address").fill("ada@example.com");
    await page.getByLabel("Project type").selectOption("new-website");
    await page.getByLabel("Budget range").selectOption("5k-10k");
    await page.getByLabel("Message").fill("A proof-led site & launch plan? Yes.");
    expect(await page.locator("form").evaluate((form) =>
      Array.from(new FormData(form as HTMLFormElement)),
    )).toEqual([]);
    const draftStatus = page
      .locator("form")
      .filter({ has: page.getByLabel("Your name") })
      .getByRole("status");

    await page.getByRole("button", { name: "Prepare email draft" }).click();

    await expect(page.getByRole("button", { name: "Preparing draft" })).toBeVisible();
    await expect(draftStatus).toHaveText("Preparing your email draft.");

    await expect(draftStatus).toContainText("Email draft requested.");
    await expect(draftStatus).toContainText("Nothing was sent.");
    await expect(draftStatus).toContainText(
      "If no mail app opened, use Email Steve or copy the address above.",
    );

    const draftHref = await page.evaluate(() => {
      const values = (window as Window & { __interceptedMailtoHrefs?: string[] }).__interceptedMailtoHrefs;
      return values?.at(-1);
    });

    expect(draftHref).toBeDefined();
    const draft = new URL(draftHref as string);
    expect(draft.protocol).toBe("mailto:");
    expect(draft.pathname).toBe(EMAIL);
    expect(draft.searchParams.get("subject")).toBe("Project inquiry: New website");
    expect(draft.searchParams.get("body")).toContain("Name: Ada Lovelace");
    expect(draft.searchParams.get("body")).toContain("A proof-led site & launch plan? Yes.");
    await expect(page).toHaveURL(/\/contact$/);
    expect(requests.join("\n")).not.toMatch(/Lovelace|ada(?:%40|@)example|new-website|5k-10k|proof-led/i);
  });
});
