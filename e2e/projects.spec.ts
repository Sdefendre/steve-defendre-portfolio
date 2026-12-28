import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

test("filters projects and reveals an inline case study", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/projects");

  await expect(page.getByText("Showing 17 of 17 projects")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(17);

  await page.getByRole("button", { name: "Client", exact: true }).click();
  await page.waitForURL("**/projects?category=Client");

  await expect(page.getByText("Showing 2 Client projects")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Client", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "Product", exact: true }).click();
  await page.waitForURL("**/projects?category=Product");
  await expect(page.getByText("Showing 10 Product projects")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(10);

  await page.goBack();
  await page.waitForURL("**/projects?category=Client");
  await expect(page.getByText("Showing 2 Client projects")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Client", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.goForward();
  await page.waitForURL("**/projects?category=Product");
  await expect(page.getByText("Showing 10 Product projects")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(10);
  await expect(page.getByRole("button", { name: "Product", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "Client", exact: true }).click();
  await page.waitForURL("**/projects?category=Client");
  await expect(page.getByText("Showing 2 Client projects")).toBeVisible();

  const firstCaseStudy = page.locator("details").first();
  await firstCaseStudy.locator("summary").click();

  await expect(firstCaseStudy).toHaveAttribute("open", "");
  await expect(firstCaseStudy.getByText("Challenge", { exact: true })).toBeVisible();
  await expect(firstCaseStudy.getByText("Approach", { exact: true })).toBeVisible();
  await expect(firstCaseStudy.getByText("Impact", { exact: true })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("serves the catalog in the first HTML and filters without refetching", async ({ page, request }) => {
  // A streamed Suspense boundary would park the articles in a hidden element.
  const html = await (await request.get("/projects")).text();
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  expect(main.match(/<article/g)).toHaveLength(17);

  await page.goto("/projects");
  await expect(page.getByRole("article")).toHaveCount(17);
  const fetched: string[] = [];
  page.on("request", (outgoing) => {
    if (outgoing.headers().rsc) fetched.push(outgoing.url());
  });
  await page.getByRole("button", { name: "Client", exact: true }).click();
  await page.getByRole("button", { name: "Client", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.goBack();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("article")).toHaveCount(17);
  expect(fetched).toEqual([]);
});

for (const { category, names, status } of [
  { category: "Research", names: ["JGAR", "MLX Recurrent Diffusion"], status: "Showing 2 Research projects" },
  { category: "Tools", names: ["Apple App Intents Skill", "Voice Butler"], status: "Showing 2 developer tools" },
]) {
  test(`home links to the ${category} catalog and preserves the filter on reload`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Decline" }).click();
    const shortcuts = page.getByRole("navigation", { name: "Browse projects by category" });
    await shortcuts.getByRole("link", { name: category, exact: true }).click();
    await page.waitForURL(`**/projects?category=${category}`);
    await expect(page.getByText(status, { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: category, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("article").locator("h3")).toHaveText(names);
    await expectNoHorizontalOverflow(page);
  });
}
