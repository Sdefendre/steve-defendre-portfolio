# Projects grid: three detached blocks → one card

The `/projects` archive rendered each project as three separate blocks: a floating
category/year/status chip row, a bordered card, then an orphaned "Case study" panel.
Cards were ~955px tall per row with dead space where short copy stretched to match a
tall neighbour.

| File | Viewport | State |
| --- | --- | --- |
| `before-desktop-1440.jpg` | 1440×900 (full page) | `main` @ `7a595c9` |
| `after-desktop-1440.jpg` | 1440×900 (full page) | this PR |
| `after-mobile-390.jpg` | 390×844 (full page) | this PR |

Capture: headless Chrome over the Chrome DevTools Protocol, `deviceScaleFactor: 1`
(desktop) / `2` (mobile), `waitUntil` replaced by a 9s settle plus `document.fonts.ready`,
full-page screenshot via `Page.getLayoutMetrics` + `Page.captureScreenshot`
(`captureBeyondViewport`), against a local `next dev` build of each tree.

## Measured deltas at 1440px

| Metric | Before | After |
| --- | --- | --- |
| Project row height | 955px | 774px |
| Card image+copy block | 801px | 657px |
| Gap between card and case-study panel | 16px | 0 (one card) |
| Separately bordered blocks per project | 3 | 1 |

Mobile at 390px: single column, `scrollWidth === clientWidth` (390), no horizontal overflow.

## What changed

- `ProjectCard` gained `chrome` (`card` | `flush`) so a parent can own the shell without
  doubling borders, and `showRoleOutcome` so role/outcome can live in the case study.
- `ProjectExplorer` now renders one `article` shell that owns the meta bar, the card
  media/copy, and the `<details>` case-study footer, pinned with `mt-auto`.
- The 5-item case-study grid that wrapped to 3+2 (leaving an empty cell) is now a
  Role/Outcome row followed by a Challenge/Approach/Impact row.
