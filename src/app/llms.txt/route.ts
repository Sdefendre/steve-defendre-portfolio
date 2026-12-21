import { aboutFacts } from "@/data/about";
import { primaryNavItems } from "@/data/navigation";
import { projects } from "@/data/projects";
import { contactLinks } from "@/data/socials";
import { resolveSiteUrl } from "@/lib/site-url.mjs";

export const dynamic = "force-static";

export function GET() {
  const siteUrl = resolveSiteUrl();
  const lines = [
    `# ${aboutFacts.name}`,
    "",
    `> ${aboutFacts.headline}, and founder of ${aboutFacts.studioName}.`,
    "",
    "Steve builds web apps, booking flows, and operations tools for small teams.",
    "His portfolio also includes local AI tools and desktop apps.",
    "",
    "## Portfolio",
    "",
    ...primaryNavItems.map(({ name, href }) => `- [${name}](${new URL(href, siteUrl)})`),
    "",
    "## Projects",
    "",
    ...projects.map(({ title, url, description }) => `- [${title}](${url}): ${description}`),
    "",
    "## Contact and social links",
    "",
    ...contactLinks.map(({ name, href, description }) => `- [${name}](${href}): ${description}`),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
