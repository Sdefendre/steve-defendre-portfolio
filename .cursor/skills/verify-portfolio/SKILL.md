---
name: verify-portfolio
description: Drive the Steve Defendre portfolio web UI (/, /about, /projects, /contact) the way a visitor does. Use when proving a local UI change, checking launch health, or capturing evidence that filters, case studies, navigation, the contact draft, or analytics consent still work.
---

# Verify portfolio

This is the control skill for the Steve Defendre portfolio, a public Next.js 16 site. A visitor uses four pages and a pair of navs. There is no login, no database, and no server-side form submit. Read `features/README.md` before you drive anything, then follow the matching feature file.

Live production is `https://steve-defendre-portfolio.vercel.app`. That URL is not a local proof of unpublished changes. Drive the instance this run launched.

## Launch

Use the production server Playwright already expects. README `npm run dev` on port 3000 is the human quickstart. Do not attach to it unless this run started it.

```bash
RUN_ID=your-run-id
.cursor/skills/verify-portfolio/helpers/launch.sh "$RUN_ID"
```

Optional second argument sets the port. Default is `3100` on `127.0.0.1`, which matches `playwright.config.ts` (`PLAYWRIGHT_TEST_BASE_URL` defaults to `http://127.0.0.1:3100`).

What launch does:

1. Creates `/tmp/portfolio-verify-$RUN_ID/` and `evidence/` under it.
2. Validates the run ID (1–64 letters/digits/underscores/hyphens, starting with a letter/digit), port (1024–65535), and literal loopback host `127.0.0.1` before creating paths. Refuses existing state or an occupied port.
3. Runs `npm ci` when `node_modules` is missing.
4. Always runs `npm run build` and requires a production `BUILD_ID`; existing or incomplete `.next` directories never bypass the build. Build output is retained in `build.log`.
5. Starts the installed Next CLI directly with Node (`next start --hostname 127.0.0.1 --port $PORT`). Records its process identity in private `instance.json` data and waits up to 60 readiness attempts for its own listener to return HTTP 200. Discovery time adds to this timeout.

Ready means launch printed `BASE_URL=` and `GET $BASE_URL/` is 200. The homepage title is `Steve Defendre | Software engineer and AI researcher`. Server stdout is `$RUN_DIR/server.log`.

Two instances can share a machine. Give each its own worktree, `RUN_ID`, and port so builds do not overwrite a running instance. There is no shared writable data. The catalog is `src/data/projects.ts`. Contact does not persist.

Do not start a second copy on a port you did not check. If `3100` is busy, use `3101` and set `PLAYWRIGHT_TEST_BASE_URL` to that origin before any Playwright command.

Teardown is Cleanup below. Launch does not kill strangers on the port.

## Doctor

Run this first whenever the instance looks wrong, before you blame the feature.

```bash
.cursor/skills/verify-portfolio/helpers/doctor.sh "$RUN_ID"
```

Pass means:

- private, strictly validated `instance.json` exists for this run and checkout
- the direct server process matches its saved kernel start time (plus boot identity), executable, user, command hash, and working directory
- the process is the sole discovered listener on the selected port (macOS and Linux use `lsof`; Linux also unions in `/proc/net/tcp*` LISTEN sockets mapped through `/proc/*/fd`, because `lsof` 4.95 on Ubuntu 24.04 drops any task whose kernel name holds an unbalanced `(` and `next start` names itself `next-server (v16.5.2)`, which truncates to `next-server (v1`; a LISTEN socket on the port that maps to no inspectable process fails closed. Identity uses public `libproc`, `ps`/`lsof` on macOS and `/proc` on Linux)
- `GET` `/`, `/about`, `/projects`, `/contact` each return 200
- those four documents have the titles in `e2e/metadata.spec.ts`
- home HTML includes `Mac apps and AI research.`

Fail means stop driving. Relaunch this `RUN_ID` after Cleanup, or pick a new `RUN_ID` and port. Do not point the browser at a listener doctor did not accept.

`/projects` renders per request, so its curl HTML already carries `Showing 17 of 17 projects`. Doctor does not assert that string because it tracks the catalog, not launch health. Assert counts and filter changes in Drive.

## Drive

Harness is Playwright in `e2e/`, plus any browser that can click the same roles. Prefer the existing specs when they cover the path. Prefer roles, accessible names, and routes over CSS, coordinates, or tab counts.

A first visit shows role `complementary`, name `Analytics consent`, with `Accept` and `Decline`. Use a fresh context when you need that bar. A stored choice hides it.

Stable handles from this repo:

| What | Handle |
| --- | --- |
| Primary nav (desktop dock and mobile dock) | `nav[aria-label="Primary navigation"]`. Two nodes are always in the DOM. Exactly one is visible. |
| Home / About / Projects / Contact | Role `link`, name `Home`, `About`, `Projects`, `Contact`. Desktop dock links also set `aria-label` to those names. |
| Skip link | Role `link`, name `Skip to content`. First Tab (Alt+Tab on WebKit). Lands on `#main-content`. |
| Home H1 | Role `heading` level 1, name `Mac apps and AI research.` |
| Home CTAs | Role `link`, name `Start a project` → `/contact`. Scope to `getByRole("main")`; from `md` up the dock has a second link with that name. Name `View projects` → `/projects`. Name `View the full project list` → `/projects`. |
| Home category shortcuts | `nav[aria-label="Browse projects by category"]` on `/`. Role `link`, names `Product`, `Research`, `Tools`, `Studio`, `Client` → `/projects?category={name}`. Full document load. |
| About H1 | Role `heading` level 1, name `About me` |
| Projects H1 | Role `heading` level 1, name `Projects` |
| Project filters | Role `group`, name `Project category filters`. Buttons `All`, `Product`, `Research`, `Tools`, `Studio`, `Client` with `aria-pressed`. |
| Filter status | `aria-live="polite"` text. All: `Showing 17 of 17 projects`. Client: `Showing 2 Client projects`. Studio: `Showing 1 Studio project`. Product: `Showing 10 Product projects`. Research shows `Showing 2 Research projects`. Tools shows `Showing 2 developer tools`. |
| Filter URL | All: `/projects`. Client: `/projects?category=Client`. The other categories follow the same `?category=` shape. Unknown values parse as All. |
| Project cards | Role `article` on `/projects` (bare external links inside region `Featured projects` on `/`). Card links use `aria-label` `{ctaLabel} for {title} (opens in new tab)`. |
| Case study | First `details` on the visible list. Summary accessible name includes `Challenge, approach, and impact for {title}`. Open state has `open`. Reveals `Role`, `Outcome`, `Challenge`, `Approach`, and `Impact`. |
| Contact H1 | Role `heading` level 1, name `Tell me what you need built.` |
| Contact fields | Labels `Your name`, `Email address`, `Project type`, `Budget range`, `Message` |
| Prepare draft | Role `button`, name `Prepare email draft`. Busy name is `Preparing draft`. |
| Copy email | Role `button`, name `Copy email`, then `Copied`. Status text `steve@defendresolutions.com copied to clipboard.` |
| Email Steve | Role `link`, name `Email Steve`. `mailto:steve@defendresolutions.com` |
| Analytics consent | Role `complementary`, name `Analytics consent`. Buttons `Accept` and `Decline`. First visit only until `portfolio-analytics-consent` is set. |

Scripted entry. From the repo root, against the instance you launched:

```bash
export PLAYWRIGHT_TEST_BASE_URL="$BASE_URL"
npx playwright test e2e/projects.spec.ts --project=chromium
```

Install Chromium once if the runner says the browser is missing: `npx playwright install chromium`.

`npm run test:e2e` runs the whole folder. Chromium runs every spec. Firefox and WebKit only run `e2e/accessibility.spec.ts`. Config sets `workers: 1` and `reuseExistingServer: true` when `CI` is unset. Leave `CI` unset so Playwright reuses `$BASE_URL` instead of spawning another `next start`.

Interactive entry. Open `$BASE_URL` at 1440×1000 unless the feature file names another viewport. Click the roles above. Do not call `document.modelContext` tools (`list-projects`, `filter-projects`, `navigate`, `open-contact`, `get-about`) as a substitute for the visitor path. Those tools exist only when the browser implements WebMCP. They are not in `e2e/`. A tool result is not UI proof.

Home `/` is a hashed static HTML rewrite (`/` → `/static-home-internal`). Nav and WebMCP send a full document load for `/`. Do not expect a client transition onto home.

Project cards and studio links open other origins in a new tab. Stay on this origin for proof, except when a feature file says to read an attribute.

Never submit a real email. The contact form only opens a `mailto:` draft. Intercept that click with `interceptMailtoDrafts(page)` from `e2e/helpers.ts`, the way `e2e/contact.spec.ts` does; without an intercept, clicking `Prepare email draft` triggers the OS mail handler before the on-page status `Email draft requested. Nothing was sent.` appears.

## Evidence

Put proof in `/tmp/portfolio-verify-$RUN_ID/evidence/`. Launch creates that directory. Cleanup must not delete it.

Minimum for a feature proof:

1. Record `RUN_ID`, `BASE_URL`, feature file, and the entry point you used (`e2e/projects.spec.ts`, the `Client` chip, and so on).
2. Capture the action and the state after it. A final screenshot alone is not enough.
3. Exercise the visitor path. Do not set React state from the console. Do not treat WebMCP output as the user journey.
4. Keep side effects honest. Contact does not write a server row. Proof is the validation text, the clipboard value, or the intercepted `mailto:` URL. Copy the Playwright spec log or a screenshot named for the step into `evidence/`.
5. After a filter, keep the live region text, the `article` count, and the URL.
6. After a case study open, keep the `open` attribute and the Challenge / Approach / Impact text.
7. Do not mock the portfolio. The only production boundary you may stub is the mail-app handoff, matching `e2e/contact.spec.ts`.

Useful capture commands once `$BASE_URL` is healthy:

```bash
EVIDENCE="/tmp/portfolio-verify-$RUN_ID/evidence"
curl -fsS "$BASE_URL/projects" -o "$EVIDENCE/projects.initial.html"
npx playwright test e2e/projects.spec.ts --project=chromium --output "$EVIDENCE/playwright-output"
```

Playwright also writes `playwright-report/` and `test-results/` in the repo. Those paths are gitignored and get overwritten. Copy anything you need into `evidence/` before you leave the run.

Proof standards:

- Real path, not an internal setter
- Action plus result
- Visible UI plus URL / clipboard / mailto when that is the effect
- Record skips with the command you ran and the precondition that failed. Do not mark a skipped entry point verified by a different path.

## Cleanup

```bash
.cursor/skills/verify-portfolio/helpers/cleanup.sh "$RUN_ID"
```

Cleanup validates the saved identity and sole listener ownership immediately before TERM and again before any KILL escalation. Next runs directly, so cleanup signals only that server process; it does not discover or kill a descendant tree. Linux uses a process descriptor when available to pin the signal target. macOS has no equivalent atomic check-and-signal API, so it rechecks kernel microsecond start time and boot identity, executable, command hash, user, cwd, and listener just before signaling.

Missing, malformed, legacy shell state, unavailable discovery, an orphan/foreign listener, or a changed identity fails closed. No unverified process is signaled, and all state/logs/evidence remain for inspection. State updates write and sync a private temporary file before atomically replacing validated `instance.json`, so a failed update preserves the last complete state. Handled failures remove only their own temporary file; abrupt process termination may leave a partial temporary file for inspection, which future writes do not reuse. Successful cleanup marks JSON state `stopped` and keeps it too. Use a new run ID for another launch. A failed startup may require manual inspection if it never establishes identity/listener ownership; cleanup intentionally refuses to guess. Legacy `instance.env` files are never sourced or migrated automatically.

After cleanup, `ls /tmp/portfolio-verify-$RUN_ID/evidence` must still list the artifacts. A cleanup that ate the proof failed.

If a launch or drive fails halfway, run this same cleanup for that `RUN_ID` before the next attempt so you do not strand a listener on `3100`.

If cleanup reports `process identity changed while waiting for exit` after a healthy run, check the port before treating the teardown as failed. When `lsof -nP -iTCP:$PORT -sTCP:LISTEN` prints nothing and no `next-server` process remains, the server exited before the state could be written and the saved pid no longer matched. Run the same cleanup again: it sees the process gone, marks the state `stopped`, and keeps the evidence.

## Helpers

Requires Python 3.9+, Node/npm, and `lsof` (macOS ships it; install it on Linux if missing). All three shell entrypoints are executable. Invoke them from the repo root with a literal `RUN_ID`.

```bash
.cursor/skills/verify-portfolio/helpers/launch.sh skill-proof-1
.cursor/skills/verify-portfolio/helpers/doctor.sh skill-proof-1
.cursor/skills/verify-portfolio/helpers/cleanup.sh skill-proof-1
```

| Script | What it does |
| --- | --- |
| `helpers/launch.sh RUN_ID [PORT]` | Builds current source, starts Next, writes `/tmp/portfolio-verify-$RUN_ID/instance.json` |
| `helpers/doctor.sh RUN_ID` | Read-only pid, port, and title check |
| `helpers/cleanup.sh RUN_ID` | Stops those pids. Keeps evidence. |
| `helpers/instance.py` | Shared validation, JSON state, discovery, and lifecycle implementation. |

`launch.sh` prints `BASE_URL` and `EVIDENCE_DIR`. Export `PLAYWRIGHT_TEST_BASE_URL` from that `BASE_URL` before Playwright. Feature recipes live under `features/`.

Helper regression coverage: `PYTHONDONTWRITEBYTECODE=1 python3 scripts/verify-portfolio-helpers.test.py`. Tests run fixture servers on available loopback ports and mock negative signal paths. CI runs this suite on Linux and macOS independently of the existing required app checks.
