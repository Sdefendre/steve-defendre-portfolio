# Home

Home is the static intro at `/`. A visitor reads the offer, sees six selected project cards, and can go to contact, a filtered category, or the full project list.

## Sub-features

- `home-load` serves the static homepage with the H1, the catalog telemetry, and the availability chip from `lg` up.
- `home-cta-contact` sends Start a project to `/contact`.
- `home-cta-projects` sends View projects and View the full project list to `/projects`.
- `home-selected-work` shows the first six catalog titles under Featured projects in GitHub pin order.
- `home-category-nav` sends Product, Research, Tools, Studio, or Client from the selected-work header to the matching `/projects?category=` view.
- `home-nav` reaches About, Projects, and Contact from the visible primary nav.

## How to get to it (user POV)

- Open `/` directly, including a full reload.
- Choose the `Home` item in the desktop dock or the mobile dock.
- Follow the Home recovery link on a missing-page screen.

## Driving it with Playwright

Preconditions:

- Doctor reports `doctor: OK` for this `RUN_ID`.
- `PLAYWRIGHT_TEST_BASE_URL` equals this run's `BASE_URL`.
- Viewport `1440×1000` unless you are proving the mobile dock (`390×844`).

- **Open home.** Go to `/`. Run `await page.goto("/")` or open `$BASE_URL/`. Title is `Steve Defendre | Software engineer and AI researcher`. Heading level 1 is `Mac apps and AI research.`
- **Availability.** At `1440×1000` the chip text `Open to new work` is visible. Below `lg` (1024px) the chip is hidden, so at `390×844` assert the H1 only. The portrait alt text is `Steve Defendre, software engineer and Army veteran`.
- **Telemetry.** The hero lists Based in / `Fall River, MA`, Portfolio / `17 projects`, and GitHub / `@Sdefendre`.
- **Contact CTA.** Choose `Start a project` in the hero. Run `page.getByRole("main").getByRole("link", { name: "Start a project" }).click()`. From `md` up the desktop dock carries a second link with that name, so an unscoped `getByRole` fails strict mode. The URL ends with `/contact` and the heading is `Tell me what you need built.`
- **Projects CTA.** Return to `/` with a full load (`page.goto("/")` or the Home nav item). Choose `View projects`. Run `page.getByRole("link", { name: "View projects" }).click()`. The URL is `/projects` and the heading is `Projects`.
- **Selected work.** On `/`, `page.getByRole("region", { name: "Featured projects" })` shows Cadence, Tandem, Apple App Intents Skill, JGAR, FreeVoiceTranscribe, and LingBot Spatial in order. Check the label `Pinned on GitHub`.
- **Category shortcuts.** In the selected-work header, the nav named `Browse projects by category` holds five links for `Product`, `Research`, `Tools`, `Studio`, and `Client`. Run `page.getByRole("navigation", { name: "Browse projects by category" }).getByRole("link", { name: "Client", exact: true }).click()`. The URL is `/projects?category=Client`, the text `Showing 2 Client projects` is visible, and the `Client` filter button has `aria-pressed=true`. Studio and Product follow the same shape and land on `Showing 1 Studio project` and `Showing 10 Product projects`. Research and Tools show `Showing 2 Research projects` and `Showing 2 developer tools` respectively. Each shortcut loads the full document.
- **Full list link.** Choose `View the full project list`. Run `page.getByRole("link", { name: "View the full project list" }).click()`. Same `/projects` result as View projects.
- **Primary nav.** From `/` at `1440×1000`, choose the visible `About` link. Run `page.getByRole("navigation", { name: "Primary navigation" }).filter({ visible: true }).getByRole("link", { name: "About" }).click()`. The URL is `/about`.
- **Scripted metadata.** Run `npx playwright test e2e/metadata.spec.ts --project=chromium -g "/ emits"`. Exactly one test runs. The home title and description match the `/` row in that spec.
- **Proof.** Save `$BASE_URL/` HTML and a screenshot that shows the H1 plus both CTAs into `evidence/home/`. The artifacts identify Steve Defendre and the two hero CTA links.

## Gotchas

- `/` is rewritten to static HTML. Choosing Home from another page does a full document load. `page.goto("/")` is the reliable return, not a client back-transition.
- Desktop primary-nav labels are `aria-label` values. Every visible word in the desktop dock (Home, About, Projects, Contact) is `aria-hidden` at every width the dock shows. Use the role name, not a CSS query on the span.
- `getByAltText("Steve Defendre")` matches both the hero portrait (`Steve Defendre, software engineer and Army veteran`) and the mounted desktop dock avatar (`Steve Defendre`) at every viewport, because the dock avatar is CSS-hidden below `md` rather than unmounted. Pass the full hero alt string with `exact: true`.
- The studio name on home is an external link. Its accessible name is `Defendre Solutions (opens in a new tab)`. The footer sits inside `main` and carries a second link with that name. The dock adds a third from `2xl`. A `main` scope still matches two links. Use `.first()` before you read the `href`. Following the link leaves this origin. Reading the `href` `https://defendresolutions.com` is enough.
- Selected work stacks vertically below the `lg` breakpoint. There is no horizontal snap row. Assert titles, not position.
- Featured project cards on `/` are bare links inside the `Featured projects` region with no `<article>` wrapper (unlike `/projects`), so `getByRole("article")` returns 0 on `/`.
- Hero telemetry `@Sdefendre` is a new-tab external link whose accessible name is `@Sdefendre (opens in a new tab)`.
- The category shortcut links share their names with the filter buttons on `/projects` and with the category chips on each card. Scope to the `Browse projects by category` nav on home and to role `button` on `/projects`.
- The missing-page screen has two links named `Home`, one in its recovery nav and one in the dock. Scope to `page.getByRole("main")` for the recovery link.
- Do not treat `npm run dev` on port 3000 as this instance unless launch started it.
