import { readFileSync } from "node:fs";

const css = readFileSync("src/app/globals.css", "utf8");

function section(start: string, end: string) {
  return css.slice(css.indexOf(start), css.indexOf(end));
}

describe("global spatial CSS contracts", () => {
  it("defines the shared shadow and spatial reveal/glow treatments", () => {
    expect(css).toMatch(/--shadow-warm:\s*rgba\(/);
    expect(css).toMatch(/\.spatial-reveal\s*\{[\s\S]*?animation:/);
    expect(css).toContain("@keyframes spatial-reveal");
    expect(css).toMatch(
      /\.spatial-glow\s*\{[\s\S]*?radial-gradient[\s\S]*?box-shadow:/,
    );
  });

  it("limits live backdrop blur to fixed overlays and never animates a filter", () => {
    const blurRules = [...css.matchAll(/([^{}]+)\{[^{}]*backdrop-filter:\s*blur\(28px\)[^{}]*\}/g)];
    expect(blurRules).toHaveLength(1);
    expect(blurRules[0][1]).toContain(".spatial-dock");
    expect(blurRules[0][1]).toContain("#posthog-consent .spatial-glass");
    expect(css).not.toMatch(/\.spatial-orb\s*\{[^}]*(?:filter|mix-blend-mode):/);
  });

  it("removes redesigned motion while keeping reveal content visible", () => {
    const reducedMotion = section(
      "@media (prefers-reduced-motion: reduce)",
      "@media (prefers-reduced-transparency: reduce)",
    );

    expect(reducedMotion).toContain("animation: none !important");
    expect(reducedMotion).toContain("transition: none !important");
    expect(reducedMotion).toMatch(
      /\.spatial-reveal\s*\{[\s\S]*?opacity:\s*1/,
    );
    expect(reducedMotion).toContain('[class*="group-hover:scale-"]');
    expect(reducedMotion).toContain("translate: none !important");
    expect(reducedMotion).toContain("scale: none !important");
  });

  it("makes nested Tailwind blur overlays opaque for reduced transparency", () => {
    const reducedTransparency = section(
      "@media (prefers-reduced-transparency: reduce)",
      "@supports not",
    );

    expect(reducedTransparency).toContain('[class*="backdrop-blur-"]');
    expect(reducedTransparency).toContain(
      "background: var(--surface-opaque) !important",
    );
    expect(reducedTransparency).toContain("backdrop-filter: none !important");
  });

  it("keeps the focused skip link fixed and visually hidden until focus", () => {
    expect(css).toMatch(/\.skip-link\s*\{[\s\S]*?position:\s*fixed;/);
    expect(css).toContain(".skip-link:where(:not(:focus):not(:focus-visible))");
    expect(css).toMatch(
      /\.skip-link:where\(:not\(:focus\):not\(:focus-visible\)\)\s*\{[\s\S]*?min-height:\s*0;[\s\S]*?clip-path:\s*inset\(50%\);/,
    );
  });

  it("switches document scroll clearance with the tablet navigation handoff", () => {
    expect(css).toMatch(
      /@media \(min-width: 48rem\)\s*\{\s*html\s*\{\s*scroll-padding-top:\s*9rem;\s*scroll-padding-bottom:\s*2rem;/,
    );
    expect(css).toMatch(
      /html\s*\{[\s\S]*?scroll-padding-top:\s*2rem;[\s\S]*?scroll-padding-bottom:\s*var\(--mobile-nav-clearance\);/,
    );
    expect(css).not.toContain("@media (min-width: 64rem)");
  });
});
