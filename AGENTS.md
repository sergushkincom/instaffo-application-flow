# Agent notes

Read this before changing the flow.

## What this repo is

A Next.js application question flow. It renders `jobs/short.json`, `jobs/long.json`, and `jobs/bad.json` from the same code. There is no backend.

## Hosting

Cloudflare Pages at https://instaffo-application-flow.pages.dev, static only. Build command `pnpm build`, output directory `out`. The old Vercel URL https://instaffo-application-flow.vercel.app stays for now. No server code allowed.

## Rules

- Interface copy lives in `i18n/en.ts` and `i18n/de.ts`. German uses du/dein. English uses you/your. Call a person Talent. The German plural is Talente.
- Do not rewrite a recruiter's question, except to strip emoji. Caps and punctuation stay.
- Colors, type, spacing, radii, and shadows for the product UI come from `tokens.css`. No raw hex, no off-scale spacing, no font weight 700, no blue.
- The phone frame in `components/DeviceFrame.tsx` is a drawing of a device. Its pixel sizes are fixed. Its colors are still tokens.
- Parse configs in `lib/schema.ts`. A bad config must not throw or show a raw error.
- Screening lives in `lib/screening.ts`. `must_be_below` is strict: the threshold itself fails.
- The payload is built in `lib/payload.ts`. Multi-select uses `values`. Everything else uses `value`. A salary is a JSON number, not a formatted string.
- Question UI lives in `components/questions/`, one file per type.
- Do not add a backend, accounts, analytics, or a dark theme.

## How to change this repo

Read `DESIGN.md`, `FOUNDATIONS.md`, and the job files before changing behavior. Change one thing at a time. Keep the functions in `schema`, `screening`, and `payload` stable, because the tests describe that contract.

## How the result is checked

Three checks, every time:

1. `pnpm test`. This covers duplicate ids, unknown types, a rule on the wrong type, the strict less-than, a missing answer failing a rule, and the payload shape (`values` against `value`, optional blanks omitted, file metadata, a salary staying an integer).
2. `pnpm build`. Types and the production build have to pass.
3. Read the diff against `DESIGN.md`, `FOUNDATIONS.md`, and the checklist below. A green test run does not excuse a broken phone layout.

Do not treat a change as finished until those three are done.

## 10-second checklist

- At 360–390px nothing is cut off, the action button is on screen, and the page does not scroll sideways.
- Tab order is sensible. `:focus-visible` is a 2px outline, 2px outside the control. Enter and Space work on choices. Escape does nothing surprising.
- Contrast is at least AA. An error is not color alone. Icon-only buttons have an accessible name. Errors use `aria-describedby` and `role="alert"`.
- German and English do not mix in our own text. Numbers follow the locale. Dates are day-first in both. Switching language keeps the answers.
- Prefill is in place for notice period (3 months), salary (95000), German (B1), and years (6), and it is labeled as coming from the profile.
- The long job with 95,000 shows the honest review, not a fake success. `bad.json` loads with no exception and no raw error.
- The first screen has the first questions on it. No console errors.
- Product UI uses tokens only.

## Tests to run

```bash
pnpm test
pnpm build
```
