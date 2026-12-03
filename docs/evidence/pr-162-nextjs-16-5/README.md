# PR #162 visual evidence: Next.js 16.4.5 to 16.5.0

Dependency-only upgrade. No application source changed, so nothing should render
differently. These pairs prove that.

| File | Source | Commit |
| --- | --- | --- |
| `before-home-desktop-1440x900.jpg` | Production, `https://steve-defendre-portfolio.vercel.app/` | `160ff0b` (main at capture time) |
| `before-home-mobile-390x844.jpg` | Production, same URL | `160ff0b` |
| `before-projects-desktop-1440x900.jpg` | Production, `/projects` | `160ff0b` |
| `before-projects-mobile-390x844.jpg` | Production, `/projects` | `160ff0b` |
| `after-home-desktop-1440x900.jpg` | Vercel preview deployment of the PR head, `/` | `e7c3458` |
| `after-home-mobile-390x844.jpg` | Vercel preview, `/` | `e7c3458` |
| `after-projects-desktop-1440x900.jpg` | Vercel preview, `/projects` | `e7c3458` |
| `after-projects-mobile-390x844.jpg` | Vercel preview, `/projects` | `e7c3458` |

Capture: Playwright Chromium (headless), viewports 1440x900 and 390x844,
`deviceScaleFactor: 1`, light color scheme, `reducedMotion: reduce`,
`waitUntil: networkidle`, then a scroll through the page so lazy images load,
another `networkidle` wait, and a full-page screenshot. Both sets were captured
with the same script within the same minute. Every `/_next/image` request on the
preview returned 200 and no image element was broken.

Result: each Before/After pair is byte-identical (`cmp` reports no difference on
all four pairs, both as the original PNG captures and as these JPEG copies).
The committed static homepage output hashes (`static-home.f21454d12502a953.css`,
`static-home.384957344bac2a01.html`) are also unchanged by the upgrade; only
`staticHomeInputHash` moved because it covers `package-lock.json`.
