# Changelog

All notable user-visible changes to this portfolio are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Fixed

- Scrolling is much smoother on every page. Only the navigation and the analytics notice blur what is behind them now, and the drifting background no longer re-blurs on each frame.
- The project list arrives with the page instead of after it, so the footer no longer jumps and the list shows without JavaScript.
- Project filters respond without reloading the page, and choosing the active filter again does nothing.
- The contact form no longer says a draft was requested after you edit it, including edits made while the draft is still being prepared.
- Links on the 404 page load the page directly instead of prefetching the static homepage as an app route.
- Homepage fonts load earlier and stay cached. Images use AVIF where supported, and browsers without WebMCP skip its tool catalog.
- Keyboard focus on Skip to content now shows a compact link above the navigation, instead of hiding it under the dock.
- Local HTTP visits to the homepage now keep CSS, images, and scripts on HTTP. Safari no longer tries to reload those files over HTTPS, which left the page unstyled.
- Updated Next.js and eslint-config-next to 16.4.2 so this site picks up the October 14, 2026 Next.js security patches (including two unauthenticated RCE fixes that were not in 16.3.8). Pinned patched transitive versions of undici, js-yaml, and browserslist. vitest stays on 4.1.11. Project category chips now leave a history entry, so browser back and forward restore the previous filter.
- Apple App Intents Skill now has a fresh preview captured from its redesigned live GitHub Pages site, with a distinct blue-and-ink capability map.

- Link validation now rejects backslashes and embedded tabs or newlines that browsers can normalize into external URLs.
- Updated Next.js and its ESLint configuration to 16.3.8, plus patched brace-expansion and undici dependencies, to clear the dependency security advisories reported on September 30, 2026.
- Contact draft overflow stays visible until the complete encoded draft fits, including after edits to other fields. The first submit remains stable for pointer users, and malformed Unicode no longer breaks draft encoding in browsers without `String.prototype.toWellFormed`.
- Static homepage freshness now covers transitive source changes and the resolved canonical origin. Regeneration validates replacement assets before publishing them and preserves existing outputs on failure.
- Homepage, route metadata, robots, and sitemap now share canonical URL resolution, rejecting malformed environment values and preferring the production origin over preview URLs.
- 404 pages now use their own Open Graph and Twitter titles instead of the
  homepage, stay out of the search index, and no longer canonicalize a missing
  URL.
- Contact form validation copy now clears once every field is valid, instead of
  leaving "Check the highlighted fields" on screen.
- Copy-email failures are announced as alerts so they are harder to miss.
- Home links that do a full page load now mark the current page for
  screen readers, same as the other nav items.
- `robots.txt` host no longer includes a trailing slash.
- Phone layout now keeps the bottom menu off the home portrait and project
  cards (photo first on small screens, shorter featured card, more bottom space).
- Long project titles such as FreeVoiceTranscribe wrap instead of getting
  clipped on tablet-width cards.
- Tablet and small-laptop navigation now shows menu words and the full
  “Start a project” button instead of mystery icons.
- Contact inquiry actions now stack on phones so “Copy email” stays on one line.
- Invalid contact-form fields now get a visible error border to match the
  “highlighted fields” status message.
- Project filter copy now says “Showing 3 Client projects” instead of the
  misleading “3 of 7 projects in Client.”
- Case study arrows now rotate when a project’s deeper read is open.

### Added

- Apple App Intents Skill in the homepage and project catalog, with an original thumbnail, GitHub link, and MIT-licensed Siri integration guidance.
- Page-level WebMCP tools for browsers that expose `document.modelContext`:
  `list-projects`, `filter-projects`, `navigate`, `open-contact`, and
  `get-about`. Humans keep the existing UI. Tools read the same project
  catalog, category chips, routes, contact email, and /about facts. They do
  not send email or invent a booking flow.
- WealthWise product card on `/projects`, pointing at the public Pages
  marketing site. Preview is a 1440×900 JPEG of the live hero and sample
  dashboard. Copy stays honest: CSV/PDF import, bundled sample numbers, no
  Plaid or live bank login.
- Portfolio projects for FreeVoiceTranscribe and Traces, with matching SVG
  previews under `public/project-previews/`.

### Changed

- Docs: AGENTS.md now tells agents to cut taglines, helper text and secondary labels, keeping legal, consent, pricing, accessibility and error text.
- Docs: AGENTS.md now tells agents to explain the failure mode, likelihood and cost, and get Steve's OK, before adding complexity for speculative race conditions or security edge cases. Real payment, auth and private-data risks are still fixed right away.
- Apple App Intents Skill now opens its download and installation website, with a screenshot of the live hero as its project preview.
- Refined the homepage showcase into a clearer public project entry point: it now states the catalog scope, distinguishes live links from prototypes, and offers direct Studio, Client, and Product routes before the selected work cards.
- Traces project card and homepage CTA now open the live GitHub Pages
  marketing site (`https://sdefendre.github.io/traces-app/`) instead of the
  source repo.
- Reorganized the `/projects` archive into a clean equal-height two-column
  grid with numbered rows, replacing the staggered constellation layout.
- Replaced stylized SVG project previews and older root PNGs with fresh
  1440×900 JPEG live captures under `public/project-previews/` for every
  project card (FreeVoice uses the product marketing page; Traces uses the
  public GitHub repo page when no hosted demo exists).
- Tightened project copy after a public readiness audit (accurate roles,
  outcomes, and stack tags; Social Media Manager Agent held back until the
  live demo is not key-gated).
- Refreshed BraidsbyRose, Velocity Care, and Command.AI blurbs
  so they match what the public sites actually show.
- Updated the public contact email from the personal Gmail address to
  `steve@defendresolutions.com` across the contact page, copy-email button,
  and metadata. The studio address is now the single public contact point.
- Refreshed README to match the current stack, routes, content model, and
  contact email policy.
- About page delivery-range and core-stack copy now reflect local AI, desktop,
  and agent work alongside client delivery.

### Removed

- Deleted leftover assets from previously removed portfolio projects
  (`nayka-portfolio.png` and an old SVG preview).
- Removed obsolete root project PNGs and SVG mock previews superseded by
  live JPEG captures.
- Deleted the merged `codex/visionos-portfolio-redesign` remote branch.

## [2026-07-15]

### Added

- VisionOS-inspired spatial redesign (PR #73): layered translucent surfaces,
  atmospheric depth and lighting, floating desktop navigation and a mobile dock,
  cinematic page composition, richer project cards, a branded spatial 404,
  a copy-email interaction, `robots.txt` and `sitemap.xml` routes, refreshed
  metadata, and updated security proxy behavior.
- Accessibility and hardening: `aria-current` on active navigation, announced
  contact copy feedback, visible focus states, motion/transparency preference
  support, safe external URL handling, and responsive layout across desktop,
  tablet, and mobile.

### Fixed

- Three.js lifecycle cleanup now captures the initialized scene before returning
  effect cleanup and cleans partial initialization against that scene; added a
  regression test for a replaced ref. Removed a remaining lint warning and applied
  safe Vitest/PostCSS dependency remediation.

## [2026-07-14]

### Changed

- Removed two portfolio projects to keep the showcased work current (PR #72).

## [2026-06-02]

### Security

- Hardened the Content Security Policy with per-request nonces (PR #71), replacing
  the previously insecure CSP configuration.
