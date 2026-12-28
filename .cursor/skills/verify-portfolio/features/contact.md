# Contact

Contact is the inquiry page at `/contact`. A visitor copies the studio email, sees required-field errors, and prepares a `mailto:` draft that does not send a message.

## Sub-features

- `contact-load` shows the inquiry heading and the studio address.
- `contact-validate` marks invalid or missing required fields—including malformed reply domains—when Prepare email draft is used.
- `contact-no-js` keeps the five draft fields, Prepare email draft, and Copy email disabled without JavaScript while leaving Email Steve active, and omits field `name` attributes so private drafts never serialize into URLs.
- `contact-copy` copies `steve@defendresolutions.com` and announces Copied.
- `contact-draft` fills the form, prepares a draft, and builds a mailto URL without sending.
- `contact-overflow` keeps a draft whose encoded `mailto:` URL would exceed 2000 characters invalid on the Message field until it fits, and opens nothing.
- `contact-secondary` exposes GitHub, LinkedIn, and Defendre Solutions as new-tab links.

## How to get to it (user POV)

- Open `/contact` directly.
- Choose `Contact` in the desktop dock or the mobile dock.
- From home or the desktop dock, choose `Start a project`.
- Follow the `Contact` recovery link on a missing-page screen.
- Choose `Email Steve` to open a bare mailto. That path skips the form.

## Driving it with Playwright

Preconditions:

- Doctor reports `doctor: OK` for this `RUN_ID`.
- `PLAYWRIGHT_TEST_BASE_URL` equals this run's `BASE_URL`.
- Viewport `390×844` for the core form specs (`e2e/contact.spec.ts` also checks `768×1024`, `1280×800`, and default Desktop Chrome for hydration, malformed-email, and no-JS coverage). Desktop is fine for reading the page.
- Clipboard read/write granted when proving copy. The contact spec does `context.grantPermissions(["clipboard-read", "clipboard-write"])`.
- Mailto clicks are intercepted. Do not let a mail app send mail. Reuse `interceptMailtoDrafts(page)` from `e2e/helpers.ts`, the `HTMLAnchorElement.prototype.click` stub that `e2e/contact.spec.ts` and `e2e/accessibility.spec.ts` call. It records each intercepted href in `window.__interceptedMailtoHrefs`.

- **Open contact.** Go to `/contact`. Run `await page.goto("/contact")`. Title is `Contact Steve Defendre | Project inquiries`. Heading level 1 is `Tell me what you need built.` The address `steve@defendresolutions.com` is visible. The form status reads `Opens a draft in your email app. You review and send it.` when idle (before submit, and again if any field is edited later).
- **Empty submit.** Choose `Prepare email draft` with empty fields. Run `page.getByRole("button", { name: "Prepare email draft" }).click()`. Alert text is `Check the highlighted fields and try again.` Labels `Your name`, `Email address`, `Project type`, `Budget range`, and `Message` each have `aria-invalid=true`.
- **Copy email.** Choose `Copy email`. Run `page.getByRole("button", { name: "Copy email" }).click()`. The button name becomes `Copied`. Status text is `steve@defendresolutions.com copied to clipboard.` `navigator.clipboard.readText()` returns that address.
- **Fill draft.** Use the same fixture as `e2e/contact.spec.ts`. Run `page.getByLabel("Your name").fill("Ada Lovelace")`, `page.getByLabel("Email address").fill("ada@example.com")`, `page.getByLabel("Project type").selectOption("new-website")`, `page.getByLabel("Budget range").selectOption("5k-10k")`, `page.getByLabel("Message").fill("A proof-led site & launch plan? Yes.")`.
- **Prepare draft.** Choose `Prepare email draft` again. The button name becomes `Preparing draft` and status text is `Preparing your email draft.` After that, status contains `Email draft requested.`, `Nothing was sent.`, and `If no mail app opened, use Email Steve or copy the address above.`
- **Mailto body.** The intercepted href protocol is `mailto:`, pathname is `steve@defendresolutions.com`, `subject` is `Project inquiry: New website`, and `body` contains `Name: Ada Lovelace` plus `A proof-led site & launch plan? Yes.`
- **Malformed email.** Fill all fields with valid values except `Email address` set to `demo@example..com`, then choose `Prepare email draft`. Focus moves to `Email address`, it has `aria-invalid=true`, its accessible description includes `Enter a valid email address.`, and `window.__interceptedMailtoHrefs` stays empty.
- **No-JS and hydration.** With `javaScriptEnabled: false`, `/contact` keeps `Email Steve` visible with `href="mailto:steve@defendresolutions.com"`, keeps all five form fields (`input, select, textarea`), `Prepare email draft`, and `Copy email` disabled, and renders zero `form [name]` attributes. With JavaScript enabled, the controls start disabled in server HTML and enable on hydration with zero layout shift.
- **Scripted path.** Run `npx playwright test e2e/contact.spec.ts --project=chromium`. Seven tests run: no-JS fallback, hydration layout stability at `390px`/`768px`/`1280px`, required-field validation plus copy email, malformed reply domain rejection (`demo@example..com`), and the encoded mailto draft (also asserting empty `FormData` and no draft PII in network requests). Title and description for `/contact` are in `e2e/metadata.spec.ts`.
- **Overflow.** On a fresh `/contact`, fill `Your name` with `Ada`, `Email address` with `ada@example.com`, `Project type` with `portfolio-refresh`, `Budget range` with `under-5k`, and `Message` with `"🙂".repeat(200)`. The Message hint ends `400/1000`. Choose `Prepare email draft`. Focus moves to the Message textbox, it has `aria-invalid=true`, its error reads `Shorten your message or use fewer special characters so the email draft works across mail apps.`, the alert is `Check the highlighted fields and try again.`, and `window.__interceptedMailtoHrefs` stays empty. The scripted version is `npx playwright test e2e/accessibility.spec.ts --project=chromium -g "oversized draft"`. Exactly one test runs. After that first failed submit it fills `"🙂".repeat(138)` and then `Your name` with `Amy`; the Message field stays `aria-invalid=true` and no draft opens. Changing `Project type` to `new-website` is the edit that clears the error. A shorter subject alone still overflows. A second Prepare then opens one draft of at most 2000 characters.
- **Secondary links.** Role `link` names include `GitHub (opens in a new tab)`, `LinkedIn (opens in a new tab)`, and `Defendre Solutions (opens in a new tab)`. At `390×844` and `1440×1000`, `GitHub` and `LinkedIn` match once and `Defendre Solutions (opens in a new tab)` with `exact: true` matches twice (the card and the site footer; without `exact: true`, substring matching also catches `Support Defendre Solutions (opens in a new tab)`). From `2xl`, the desktop dock social nav adds a match for all three (`2`, `2`, and `3` matches), with the dock icon first. Scope to `main` (plus `.first()` for `Defendre Solutions (opens in a new tab)`) when asserting the cards, or assert the count instead of `.click()`. Visible host text includes `github.com/Sdefendre` and `defendresolutions.com` (pass `exact: true` on `defendresolutions.com` so it does not also match `steve@defendresolutions.com`).
- **Proof.** Save the Playwright log for `e2e/contact.spec.ts` into `evidence/contact/`. If you drive by hand, keep a screenshot of the validation alert and a text file with the intercepted mailto URL. Never keep a sent message, because nothing should have been sent.

## Gotchas

- The form is `noValidate`. Browser native bubbles are not the proof, though email validation still checks native `validity.typeMismatch` (so malformed domains like `demo@example..com` fail with `Enter a valid email address.`). Wait for the on-page alert and `aria-invalid`. Scope form `alert` and `status` queries to `page.locator("form")` (`page.locator("form").getByRole("alert")` / `getByRole("status")`); Next.js mounts a route announcer with `role="alert"` and `Copy email` mounts a second `role="status"`, so bare queries fail strict mode.
- The five draft fields, `Prepare email draft`, and `Copy email` intentionally start `disabled` in server HTML until hydration completes (and stay `disabled` when JavaScript is off), and fields omit `name` attributes so native submission cannot put draft values in a URL. Wait for the controls to become enabled before interacting, and do not query fields by `[name=...]`.
- Message must be at least 10 characters after trim. A shorter string stays on the validation path with `Add a bit more detail so I can prepare the draft.` An empty Message says `Add a short message so I can prepare the draft.` instead.
- Fields cap input: name 80, email 254, message 1000 characters, and the Message hint shows `{length}/1000`. The overflow error is separate from those caps. It triggers on the encoded `mailto:` URL length (2000), so 200 emoji (400 characters) trip it even though the field cap allows 1000. It is revealed on submit, not on blur, and it stays until a contributing field edit makes the URL fit.
- `Preparing draft` lasts about 300ms. Assert that name immediately after click, then wait for the ready status. A fixed sleep is the wrong signal. Editing any field during that 300ms window (or after `Email draft requested.`) cancels the timer, re-enables `Prepare email draft`, and returns status to `Opens a draft in your email app. You review and send it.`, so do not mutate fields before asserting the ready status.
- `Email Steve` is a bare `mailto:` link with no subject. `interceptMailtoDrafts(page)` only stubs programmatic `HTMLAnchorElement.prototype.click()` (the form path), not a Playwright or user click on the `Email Steve` anchor, so clicking it can still open an OS mail composer. Assert its `href` attribute (`mailto:steve@defendresolutions.com`) instead of clicking it, and use the form path for draft proof.
- Copy needs a clipboard. Headless or permission-denied runs show `Try copy again` and an alert that starts with `Copy attempt`. That is a failed copy, not proof.
- Support in the studio footer is named `Support Defendre Solutions (opens in a new tab)`. It is optional and not required for a contact proof.
- `open-contact` WebMCP only opens `/contact` and returns the email. It does not fill or send the form. Do not treat a tool payload as a prepared draft.
