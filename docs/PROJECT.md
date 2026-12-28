# Project passport

## Goal

After a Talent starts an application, this flow asks the questions the company attached to the job. One codebase reads any config that follows the schema, including a messy one, on a phone, in German and English.

The flow is built so more people can finish. Short questions sit together. A long answer or a file gets its own step. Values already on the profile are filled in and labeled. When an answer fails a company rule, review asks the Talent to change it. The threshold stays hidden. The last screen reports what happened on this device.

## Audience

Talent answering questions after they start an application. Most of those starts are on a phone.

Recruiters write the questions. This screen shows their wording as written, with emoji removed.

## Built and working today

The three sample jobs run from one Next.js app:

- Kranich Health GmbH (`jobs/short.json`)
- Nordlicht Software GmbH (`jobs/long.json`)
- Muster Consulting AG (`jobs/bad.json`)

Working now:

- German and English interface. Switching language keeps the answers.
- Prefill for notice period, salary, German level, and years of experience, labeled as coming from the profile.
- Screening on the review step. The long job with a salary of 95,000 shows that review.
- `bad.json` loads. Duplicate ids, unknown types, and a rule on the wrong type leave the page usable.
- A draft stays in this browser, one per job.
- On a wide window the flow sits in a phone frame. On a phone it fills the screen.
- Next and Back slide the question group in from the direction of the step. Forward comes from the right. Back comes from the left.
- The progress bar eases to the new step.
- A validation error, and the screening block on review, open and close in height.
- Send on the review step morphs from the label to a spinner, then a check mark.
- The confirmation screen lists three next steps, one after another.
- Reduced motion makes those changes instant.
- `pnpm test` and `pnpm build`.

Live preview: https://instaffo-application-flow.vercel.app

Sending stays on this device. The last screen confirms what happened. A file is kept as its name, type, and size.

## Next

- Put the MIT license text in the repository.
- Keep the live preview on cheap static hosting.
- A real submit, if this ever leaves the take-home. Until then the confirmation screen stays honest.
- A draft that follows the Talent to another device.
- The open questions in [DECISIONS.md](../DECISIONS.md): whether to show a salary threshold, whether a years minimum should be a screening rule, and which file types a cover letter should accept.

## Constraints

- Static-first. Job files and the profile ship with the page. There is no backend, no accounts, and no database.
- No middleware. Answers are not rendered on the server. The flow runs in the browser.
- Keep hosting cheap. No paid APIs and no analytics vendor.
- License: MIT.
- No dark theme. Product colors, type, and spacing come from `tokens.css`.
