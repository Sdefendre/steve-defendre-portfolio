# Projects

Projects is the catalog at `/projects`. A visitor filters by Product, Research, Tools, Studio, or Client, reads the live count, and opens an inline case study for challenge, approach, and impact.

## Sub-features

- `projects-load` shows all 17 project articles and `Showing 17 of 17 projects`.
- `projects-filter-client` presses Client, shows two articles, and writes `/projects?category=Client`.
- `projects-filter-studio` presses Studio and shows one article, Defendre Solutions.
- `projects-filter-product` presses Product and shows ten articles.
- `projects-filter-research` shows the two research projects.
- `projects-filter-tools` shows both developer tools.
- `projects-filter-all` returns to `/projects` and 17 articles.
- `projects-url-entry` opens `/projects?category=Client` and lands on the Client chip already pressed.
- `projects-history` restores the previous chip, count, and `?category=` URL on browser Back and Forward.
- `projects-case-study` opens the first visible case study and reveals Challenge, Approach, and Impact.
- `projects-prototype-label` keeps Prototype projects (`LingBot Spatial`, `MLX Recurrent Diffusion`, `Traces`, and `WealthWise`) marked `Prototype` without live-deployment alt text.

## How to get to it (user POV)

- Open `/projects` directly.
- Choose `Projects` in the desktop dock or the mobile dock.
- Follow the `Projects` recovery link on a missing-page screen.
- From home, choose `View projects` or `View the full project list`.
- From home, choose `Product`, `Research`, `Tools`, `Studio`, or `Client` in the nav named `Browse projects by category`. That lands on the filtered URL with the matching chip already pressed.
- Open a filtered URL such as `/projects?category=Research` or `/projects?category=Tools`.
- Choose a category button in the group named `Project category filters`.
- After choosing a different chip, use the browser Back and Forward buttons. Back restores the previous chip, count, and URL.

## Driving it with Playwright

Preconditions:

- Doctor reports `doctor: OK` for this `RUN_ID`.
- `PLAYWRIGHT_TEST_BASE_URL` equals this run's `BASE_URL`.
- Viewport `1440×1000`.
- Catalog still has the 17 titles listed in `features/README.md`. If `src/data/projects.ts` changed, update the counts in this file before asserting them.

- **Open projects.** Go to `/projects`. Run `await page.setViewportSize({ width: 1440, height: 1000 })` then `await page.goto("/projects")`. Heading level 1 is `Projects`. Title is `Projects | Steve Defendre`.
- **All state.** Text `Showing 17 of 17 projects` is visible. Role `article` count is `17`. Button `All` has `aria-pressed=true`. The other five filter buttons are `false`. URL has no `category` query.
- **Client filter.** Choose `Client`. Run `page.getByRole("button", { name: "Client", exact: true }).click()`. Text `Showing 2 Client projects` is visible. Role `article` count is `2`. Visible titles are BraidsbyRose and Velocity Care LLC. Wait for `page.waitForURL("**/projects?category=Client")` before reading the address bar. Button `Client` is `aria-pressed=true`.
- **URL entry.** Run `page.goto("/projects?category=Client")` on a fresh load. The Client chip is pressed and the same two articles render without another click.
- **Studio filter.** Choose `Studio`. Run `page.getByRole("button", { name: "Studio", exact: true }).click()`. Text `Showing 1 Studio project` is visible. One article remains, titled Defendre Solutions. URL is `/projects?category=Studio`.
- **Product filter.** Choose `Product`. Run `page.getByRole("button", { name: "Product", exact: true }).click()`. Text `Showing 10 Product projects` is visible. Titles in order are Cadence, Tandem, FreeVoiceTranscribe, LingBot Spatial, Spindle City, UMB Campus 3D, Houseview, Traces, WealthWise, and Command.AI. URL is `/projects?category=Product`.
- **Research filter.** Choose `Research`. Check `/projects?category=Research`, `Showing 2 Research projects`, JGAR, and MLX Recurrent Diffusion.
- **Tools filter.** Choose `Tools`. Check `/projects?category=Tools`, `Showing 2 developer tools`, Apple App Intents Skill, and Voice Butler. The Apple card link is named `Get the skill for Apple App Intents Skill (opens in new tab)` and its `project-status` is `Live`.
- **Reset.** Choose `All`. Run `page.getByRole("button", { name: "All", exact: true }).click()`. Count text, article count, and URL return to the All state.
- **History.** From All, choose `Client`, then `Product`. Run `page.goBack()` and wait for `page.waitForURL("**/projects?category=Client")`. Text `Showing 2 Client projects` is visible, article count is `2`, and button `Client` is `aria-pressed=true`. `page.goForward()` restores Product the same way.
- **Case study.** History leaves Product pressed. Choose `Client` again, wait for `page.waitForURL("**/projects?category=Client")`, then open the first `details`. Run `page.getByRole("button", { name: "Client", exact: true }).click()` and `page.locator("details").first().locator("summary").click()`. That `details` has attribute `open`. Text `Role`, `Outcome`, `Challenge`, `Approach`, and `Impact` is visible inside it. The first Client case study belongs to BraidsbyRose.
- **Scripted path.** Run `npx playwright test e2e/projects.spec.ts --project=chromium`. Four tests run: (1) All count, Client/Product filtering, Back/Forward history, and opening the first case study; (2) all 17 `<article>` tags present inside `<main>` in the first HTML (no streamed fallback jump), zero RSC refetches on chip clicks, and clicking an already-active chip adds no duplicate history entry; (3–4) following `Research` and `Tools` links from home on mobile (`390×844`) and verifying each filter persists across reload. Check Studio and All separately.
- **Prototype honesty.** Run `npx playwright test e2e/accessibility.spec.ts --project=chromium -g "prototype preview"`. That spec asserts `Traces` and `WealthWise` show `project-status` text `Prototype` with image alts `Preview of the Traces project` and `Preview of the WealthWise project` (no `live` wording). `LingBot Spatial` and `MLX Recurrent Diffusion` are also `Prototype` with the same `Preview of the {title} project` alt pattern; check them too when auditing all four prototypes.
- **Proof.** Capture the Client filtered view. Save `evidence/projects/client.aria.txt` or the Playwright output, plus a screenshot that shows `Showing 2 Client projects`, two articles, and an open case study. Record the URL in the same folder.

## Gotchas

- Chip clicks update the `?category=` URL synchronously via `window.history.pushState` (All goes to `/projects` with no query) with zero RSC refetches, and clicking the already-active chip is a no-op (no duplicate Back entry). Keep `page.waitForURL(...)` after Back/Forward or cross-page navigation.
- `Voice Butler` has no preview image (it renders an initials fallback), so `<img>` count is 16 on `All` and 1 on `Tools`, not 17 and 2.
- On `/projects`, status and case-study `dt` labels (`Role`, `Outcome`, `Challenge`, `Approach`, `Impact`) sit in `uppercase` rows. DOM and Playwright `toHaveText` are `Live` / `Prototype` and title-case labels; `innerText()` returns uppercase strings (`LIVE`, `PROTOTYPE`, `ROLE`, `OUTCOME`, `CHALLENGE`, `APPROACH`, `IMPACT`). Prefer `toHaveText`.
- Filter buttons share names with category chips on each card. Use `getByRole("button", { name: "Client", exact: true })`, not `getByText("Client")`.
- Count copy is singular for one match: `Showing 1 Studio project`. Do not assert `projects` on Studio.
- `?category=` is case-sensitive. `client` or `CLIENT` parses as All.
- `/projects` renders per request, so curl HTML already contains `Showing 17 of 17 projects` and 17 `<article>` tags. That proves the catalog, not the chips. Filter changes and `aria-pressed` still need a hydrated browser.
- Case study summary visible text is `Case study` above `Challenge, approach, and impact`. The title is in an `.sr-only` span inside that second line, so the accessible name includes `for {title}` and `getByText` with `exact: true` on `Challenge, approach, and impact` fails. Match by substring.
- Project cards are whole-card links to other origins. Opening `Visit studio for Defendre Solutions (opens in new tab)` leaves this app. Stay on `/projects` for filter and case-study proof.
- WebMCP `filter-projects` navigates to the same `?category=` URLs. Using the tool is not clicking the chip. Prove the chip or the typed URL.
- Empty-state copy `Nothing in {category} right now.` only appears if a category has zero rows. The current catalog has at least one in each chip.
