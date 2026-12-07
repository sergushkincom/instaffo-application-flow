# Application question flow

![The application flow on three phones: the first questions, a question group, and the review](docs/hero-3-phones@2x.png)

What a Talent sees after starting an application. The three job files in `jobs/` all run in the same flow, in German and English.

## Run

Node 22 and pnpm 10.

```bash
pnpm i
pnpm dev
```

Open http://localhost:3000

```bash
pnpm test
pnpm build
```

## Job and language

The job menu and the DE/EN switch stay at the top. Changing language keeps what you already entered. Each job keeps its own answers in this browser.

- Kranich Health GmbH is `jobs/short.json`
- Nordlicht Software GmbH is `jobs/long.json`
- Muster Consulting AG is `jobs/bad.json`

On a wide window the flow sits in a phone frame. On a phone it fills the screen.

## Structure

- `lib/schema.ts` reads a job and drops questions that are not usable
- `lib/screening.ts` checks the rules
- `lib/payload.ts` builds the JSON the company would get
- `components/questions/` one file per question type
- `components/DeviceFrame.tsx` the phone frame for wide windows
- `i18n/en.ts` and `i18n/de.ts` the interface copy
- [DECISIONS.md](DECISIONS.md) why the flow is shaped this way
- [AGENTS.md](AGENTS.md) rules for an agent working in this repo

## Design exploration

The screens and the prototype are in [this Figma file](https://www.figma.com/design/hrxgw6U1mdRU9AiU4rTTdV). You can also [open the prototype](https://www.figma.com/proto/hrxgw6U1mdRU9AiU4rTTdV/Instaffo-take-home---application-flow?page-id=0%3A1&node-id=4-13&starting-point-node-id=4-13&scaling=scale-down).

![Why short questions are grouped, and why a file or a long answer stands alone](docs/0-reasoning@2x.png)

Longer flows get finished less often. In the sample, 1–3 questions finish 86% of the time and 10 or more finish 46%. Most starts are on a phone, and a multiline answer or a file is where people leave. The salary already stored for this Talent is 95,000, which fails the rule on the long job.

![The first step, with the time estimate](docs/1-entry-time-estimate-en@2x.png)

So short questions travel in small groups, a long answer or a file gets its own step, and the review step tells you to change the answer and send, or to leave. The threshold stays hidden. The alternatives were one long page, or one question per screen.

![A group of questions already filled from the profile, English](docs/2-question-group-prefilled-en@2x.png)

![The same group in German](docs/2b-question-group-prefilled-de@2x.png)

![Review when the salary is above the job's range](docs/3-review-screening-en@2x.png)

![A validation error on a number](docs/4-validation-error-de@2x.png)

![No file chosen yet](docs/4b-upload-choose-de@2x.png)

![A file added](docs/4c-upload-added-de@2x.png)

![A file that is larger than 5 MB](docs/4d-upload-error-de@2x.png)

Wide windows show that same mobile flow inside a phone, so a desktop preview is still the thing a Talent would actually use.

![The first step in the phone frame](docs/phone-entry-en@2x.png)

![A question group in the phone frame, English](docs/phone-question-en@2x.png)

![A question group in the phone frame, German](docs/phone-question-de@2x.png)

![Review in the phone frame](docs/phone-review-en@2x.png)

![Choosing a file in the phone frame](docs/phone-upload-de@2x.png)

![A file added in the phone frame](docs/phone-upload-added-de@2x.png)

![A file that is too large, in the phone frame](docs/phone-upload-error-de@2x.png)

![A validation error in the phone frame](docs/phone-validation-de@2x.png)

## Live preview

https://instaffo-application-flow.vercel.app/?x-vercel-protection-bypass=6qTLOmSGpKdeNqVToIBs0747fYzfB3Tp&x-vercel-set-bypass-cookie=true

## Left out

- A backend, accounts, and a database
- Analytics code. What to measure is written in DECISIONS.md
- Continuing the same draft on another device. This browser keeps one
- Translating the recruiter's questions
- A dark theme
- Motion beyond hover
- A full design-system writeup
- End-to-end tests on every browser

## Known issues

- Sending does not call a server. The last screen confirms what happened.
- A file is kept as its name, type, and size. The bytes are not stored.
- Question language is a guess from the words. A one-word label follows the job's language.
- A numeric minimum, such as 5 years of React on the messy job, blocks a lower honest number. The message says so, and you can leave.
- Recruiter wording is unchanged, including formal "Sie" and a double negative.
- iOS can zoom a field, because the type scale uses 14px for inputs.
