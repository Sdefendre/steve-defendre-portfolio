# Contact

Contact is the inquiry page at `/contact`. A visitor copies the studio email, sees required-field errors, and prepares a `mailto:` draft that does not send a message.

## Sub-features

- `contact-load` shows the inquiry heading and the studio address.
- `contact-validate` marks every required field invalid when Prepare email draft is used on an empty form.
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
- Viewport `390×844` for the scripted form specs. Desktop is fine for reading the page.
- Clipboard read/write granted when proving copy. The contact spec does `context.grantPermissions(["clipboard-read", "clipboard-write"])`.
- Mailto clicks are intercepted. Do not let a mail app send mail. Reuse `interceptMailtoDrafts(page)` from `e2e/helpers.ts`, the `HTMLAnchorElement.prototype.click` stub that `e2e/contact.spec.ts` and `e2e/accessibility.spec.ts` call. It records each intercepted href in `window.__interceptedMailtoHrefs`.

- **Open contact.** Go to `/contact`. Run `await page.goto("/contact")`. Title is `Contact Steve Defendre | Project inquiries`. Heading level 1 is `Tell me what you need built.` The address `steve@defendresolutions.com` is visible. The form status reads `Opens a draft in your email app. You review and send it.` until the first submit.
- **Empty submit.** Choose `Prepare email draft` with empty fields. Run `page.getByRole("button", { name: "Prepare email draft" }).click()`. Alert text is `Check the highlighted fields and try again.` Labels `Your name`, `Email address`, `Project type`, `Budget range`, and `Message` each have `aria-invalid=true`.
- **Copy email.** Choose `Copy email`. Run `page.getByRole("button", { name: "Copy email" }).click()`. The button name becomes `Copied`. Status text is `steve@defendresolutions.com copied to clipboard.` `navigator.clipboard.readText()` returns that address.
- **Fill draft.** Use the same fixture as `e2e/contact.spec.ts`. Run `page.getByLabel("Your name").fill("Ada Lovelace")`, `page.getByLabel("Email address").fill("ada@example.com")`, `page.getByLabel("Project type").selectOption("new-website")`, `page.getByLabel("Budget range").selectOption("5k-10k")`, `page.getByLabel("Message").fill("A proof-led site & launch plan? Yes.")`.
- **Prepare draft.** Choose `Prepare email draft` again. The button name becomes `Preparing draft` and status text is `Preparing your email draft.` After that, status contains `Email draft requested.`, `Nothing was sent.`, and `If no mail app opened, use Email Steve or copy the address above.`
- **Mailto body.** The intercepted href protocol is `mailto:`, pathname is `steve@defendresolutions.com`, `subject` is `Project inquiry: New website`, and `body` contains `Name: Ada Lovelace` plus `A proof-led site & launch plan? Yes.`
- **Scripted path.** Run `npx playwright test e2e/contact.spec.ts --project=chromium`. That file covers validation, copy, and the intercepted draft. Title and description for `/contact` are in `e2e/metadata.spec.ts`.
- **Overflow.** On a fresh `/contact`, fill `Your name` with `Ada`, `Email address` with `ada@example.com`, `Project type` with `portfolio-refresh`, `Budget range` with `under-5k`, and `Message` with `"🙂".repeat(200)`. The Message hint ends `400/1000`. Choose `Prepare email draft`. Focus moves to the Message textbox, it has `aria-invalid=true`, its error reads `Shorten your message or use fewer special characters so the email draft works across mail apps.`, the alert is `Check the highlighted fields and try again.`, and `window.__interceptedMailtoHrefs` stays empty. The scripted version is `npx playwright test e2e/accessibility.spec.ts --project=chromium -g "oversized draft"`. Exactly one test runs. After that first failed submit it fills `"🙂".repeat(138)` and then `Your name` with `Amy`; the Message field stays `aria-invalid=true` and no draft opens. Changing `Project type` to `new-website` is the edit that clears the error. A shorter subject alone still overflows. A second Prepare then opens one draft of at most 2000 characters.
- **Secondary links.** Role `link` names include `GitHub (opens in a new tab)`, `LinkedIn (opens in a new tab)`, and `Defendre Solutions (opens in a new tab)`. At `390×844` and `1440×1000`, `GitHub` and `LinkedIn` match once and `Defendre Solutions` matches twice (the card and the site footer). From `2xl`, the desktop dock social nav adds a match for all three (`2`, `2`, and `3` matches), with the dock icon first. Pass `exact: true` on `Defendre Solutions`, and scope to `main` (plus `.first()` for `Defendre Solutions`) when asserting the cards, or assert the count instead of `.click()`. Visible host text includes `github.com/Sdefendre` and `defendresolutions.com`.
- **Proof.** Save the Playwright log for `e2e/contact.spec.ts` into `evidence/contact/`. If you drive by hand, keep a screenshot of the validation alert and a text file with the intercepted mailto URL. Never keep a sent message, because nothing should have been sent.

## Gotchas

- The form is `noValidate`. Browser native bubbles are not the proof. Wait for the on-page alert and `aria-invalid`. Scope form `alert` and `status` queries to `page.locator("form")` (`page.locator("form").getByRole("alert")` / `getByRole("status")`); Next.js mounts a route announcer with `role="alert"` and `Copy email` mounts a second `role="status"`, so bare queries fail strict mode.
- Message must be at least 10 characters after trim. A shorter string stays on the validation path with `Add a bit more detail so I can prepare the draft.` An empty Message says `Add a short message so I can prepare the draft.` instead.
- Fields cap input: name 80, email 254, message 1000 characters, and the Message hint shows `{length}/1000`. The overflow error is separate from those caps. It triggers on the encoded `mailto:` URL length (2000), so 200 emoji (400 characters) trip it even though the field cap allows 1000. It is revealed on submit, not on blur, and it stays until a contributing field edit makes the URL fit.
- `Preparing draft` lasts about 300ms. Assert that name immediately after click, then wait for the ready status. A fixed sleep is the wrong signal.
- `Email Steve` is a bare mailto with no subject. Proving it without an intercept can open a real mail composer. Prefer the form path and the spec stub.
- Copy needs a clipboard. Headless or permission-denied runs show `Try copy again` and an alert that starts with `Copy attempt`. That is a failed copy, not proof.
- Support in the studio footer is named `Support Defendre Solutions (opens in a new tab)`. It is optional and not required for a contact proof.
- `open-contact` WebMCP only opens `/contact` and returns the email. It does not fill or send the form. Do not treat a tool payload as a prepared draft.
