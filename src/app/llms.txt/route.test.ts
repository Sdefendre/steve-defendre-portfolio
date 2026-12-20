import { expect, test } from "vitest";
import { projects } from "@/data/projects";
import { contactLinks } from "@/data/socials";
import { resolveSiteUrl } from "@/lib/site-url.mjs";
import { GET } from "./route";

test("llms.txt links the portfolio, projects and contact options", async () => {
  const response = GET();
  expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
  const text = await response.text();
  expect(text).toMatch(/^# Steve Defendre\n\n> /);
  for (const path of ["/", "/projects", "/about", "/contact"]) {
    expect(text).toContain(`](${new URL(path, resolveSiteUrl())})`);
  }
  for (const { title, url, description } of projects) {
    expect(text).toContain(`- [${title}](${url}): ${description}`);
  }
  for (const { href } of contactLinks) {
    expect(text).toContain(`](${href})`);
  }
});
