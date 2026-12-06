# garden/single-cx evidence

The Before/After images are hosted as GitHub PR attachments on https://github.com/Sdefendre/steve-defendre-portfolio/pull/164, not in this directory.

Production builds (`npm run build && next start`) of origin/main 818fd5f (Before) and this branch (After),
captured full-page with Playwright at 1440x900 DPR 1 (desktop) and 390x844 DPR 2 (phone), reduced motion,
after scrolling the page and waiting for every image.

- All six PNG captures (`/`, `/projects`, `/contact` x desktop/phone) are byte-identical Before vs After.
- `/` HTML: byte-identical (the home page is served from the committed static HTML, whose hash did not change).
- `/projects` and `/contact` HTML: identical once per-request CSP nonces and `<script>` contents are removed. The only
  differences are the nonces and JS chunk/module references, because `cx` now lives in its own module.
