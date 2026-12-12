import { expect, test } from "@playwright/test";

const preview = "/project-previews/defendre-solutions.jpg";

test("mobile About loads one portrait at the displayed size", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  await page.getByRole("button", { name: "Decline" }).click();
  await page.evaluate(() => document.fonts.ready);
  const portrait = page.getByAltText("Steve Defendre, founder of Defendre Solutions");
  const source = await portrait.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    img.scrollIntoView({ block: "center" });
    return img.currentSrc;
  });
  const portraits = await page.evaluate(() =>
    performance.getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter((url) => new URL(url).searchParams.get("url") === "/headshot.jpg"),
  );
  expect(portraits).toEqual([source]);
  expect(new URL(source).searchParams.get("w")).toBe("256");
});

test("the optimizer returns a resized WebP that the browser can decode", async ({
  request,
  page,
}) => {
  const response = await request.get("/_next/image", {
    params: { url: preview, w: "640", q: "75" },
    headers: { Accept: "image/webp" },
  });

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/webp");

  // Decode the actual optimizer response, rather than checking only its headers.
  const body = await response.body();
  await page.setContent(
    `<img alt="Optimized project preview" src="data:image/webp;base64,${body.toString("base64")}">`,
  );
  const image = page.getByRole("img", { name: "Optimized project preview" });
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => ({
    complete: element.complete,
    width: element.naturalWidth,
    height: element.naturalHeight,
  }))).toEqual({ complete: true, width: 640, height: 400 });
});

for (const invalidRequest of [
  {
    name: "a source outside the remote image allowlist",
    params: { url: "https://example.com/untrusted.jpg", w: "640", q: "75" },
    nextDiagnostic: '"url" parameter is not allowed',
  },
  {
    name: "an unsupported resize width",
    params: { url: preview, w: "13", q: "75" },
    nextDiagnostic: '"w" parameter (width) of 13 is not allowed',
  },
]) {
  test(`the optimizer rejects ${invalidRequest.name}`, async ({ request }) => {
    const response = await request.get("/_next/image", {
      params: invalidRequest.params,
    });

    expect(response.status()).toBe(400);
    expect(response.headers()["content-type"] ?? "").not.toMatch(/^image\//);
    // Vercel handles image optimization before Next and returns a typed error
    // instead of Next's detailed diagnostic. An unrelated platform error fails.
    const platformError = response.headers()["x-vercel-error"];
    if (platformError !== undefined) {
      expect(platformError).toBe("INVALID_IMAGE_OPTIMIZE_REQUEST");
    } else {
      expect(await response.text()).toContain(invalidRequest.nextDiagnostic);
    }
  });
}
