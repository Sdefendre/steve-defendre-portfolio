import { expect, test } from "@playwright/test";

const previewImagePath = "/project-previews/defendre-solutions.jpg";
const previewImageAlt = "Steve Defendre portfolio preview";

const routes = [
  {
    path: "/",
    title: "Steve Defendre | Software engineer and AI researcher",
    description:
      "Steve Defendre builds Mac and visionOS apps and researches adaptive computation. He’s an Army veteran and founder of Defendre Solutions.",
  },
  {
    path: "/about",
    title: "About Steve Defendre | Engineer and Army veteran",
    description:
      "Meet Steve Defendre, a software engineer, AI researcher, Army veteran, and founder of Defendre Solutions in Fall River, MA.",
  },
  {
    path: "/projects",
    title: "Projects | Steve Defendre",
    description:
      "Explore Steve Defendre’s Mac and visionOS apps, AI research, developer tools, 3D maps, and client work.",
  },
  {
    path: "/contact",
    title: "Contact Steve Defendre | Project inquiries",
    description:
      "Email Steve Defendre about a software project, or find him on GitHub and LinkedIn.",
  },
  {
    path: "/this-page-does-not-exist",
    title: "Page not found | Steve Defendre",
    description: "That page is gone. Home, projects, and contact still work.",
  },
] as const;

test.describe("social metadata", () => {
  for (const route of routes) {
    test(`${route.path} emits one consistent social image descriptor`, async ({ page }) => {
      await page.goto(route.path);

      await expect(page).toHaveTitle(route.title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        route.description,
      );
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        route.title,
      );
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
        "content",
        route.description,
      );
      await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
        "content",
        route.title,
      );
      await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
        "content",
        route.description,
      );

      if (route.path === "/contact") {
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/contact$/);
        for (const [property, content] of [
          ["og:url", /\/contact$/],
          ["og:type", "website"],
          ["og:locale", "en_US"],
          ["og:site_name", "Steve Defendre Portfolio"],
        ] as const) {
          await expect(page.locator(`meta[property="${property}"]`)).toHaveAttribute("content", content);
        }
      }

      const expectedTags = [
        ['meta[property="og:image"]', previewImagePath],
        ['meta[property="og:image:width"]', "1440"],
        ['meta[property="og:image:height"]', "900"],
        ['meta[property="og:image:alt"]', previewImageAlt],
        ['meta[name="twitter:image"]', previewImagePath],
        ['meta[name="twitter:image:alt"]', previewImageAlt],
      ] as const;

      for (const [selector, content] of expectedTags) {
        const tag = page.locator(selector);
        await expect(tag).toHaveCount(1);
        await expect(tag).toHaveAttribute(
          "content",
          content === previewImagePath ? new RegExp(`${previewImagePath}$`) : content,
        );
      }
    });
  }
});
