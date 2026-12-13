import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, interceptMailtoDrafts } from "./helpers";

const EMAIL = "steve@defendresolutions.com";

test.describe("contact without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("offers direct email without a form that could submit private draft fields", async ({ page }) => {
    await page.goto("/contact");

    const email = page.getByRole("link", { name: "Email Steve" });
    await expect(email).toBeVisible();
    await expect(email).toHaveAttribute("href", `mailto:${EMAIL}`);
    await expect(page.locator("form")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Copy email" })).toHaveCount(0);
  });
});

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

    await page.getByRole("button", { name: "Copy email" }).click();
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
    await page.getByLabel("Your name").fill("Ada Lovelace");
    await page.getByLabel("Email address").fill("ada@example.com");
    await page.getByLabel("Project type").selectOption("new-website");
    await page.getByLabel("Budget range").selectOption("5k-10k");
    await page.getByLabel("Message").fill("A proof-led site & launch plan? Yes.");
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
  });
});
