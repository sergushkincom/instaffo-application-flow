# Decisions

## Problem as I understood it

After "Start application", a Talent answers the questions a company attached to a job. The flow has to render any config that follows the schema, including the messy one, in German and English, on a phone. Some answers are already on the profile. Some answers can make the company reject the application automatically, and the company then never sees it.

## What the sample numbers say

From `data/`, over 8 weeks and 8,700 starts:

- Finish rate by length: 1–3 questions 86.0% (3,620/4,210), 4–6 76.1% (2,320/3,050), 7–9 62.7% (740/1,180), 10 or more 46.2% (120/260).
- Phone 74.0% (3,920/5,300), desktop 84.7% (2,880/3,400).
- 10.1% (880/8,700) left before the first question.
- Drop-off by step: select 2.0%, boolean 2.0%, date 4.0%, numeric 5.0%, single-line text 5.0%, multiline text 13.0% (median 95s), file 16.1% (median 48s).
- Already filled from the profile: select 48%, numeric 61%, everything else 0%.

Talent feedback in the same folder: don't ask again for something already on the profile, don't ask for salary with no context, and a file upload that fails on a phone ends the application. Recruiters say they read the free text, and they add questions because too many applications do not fit.

## D1. How the questions are grouped

One long page is fast on a desktop and a wall on a phone. One question per screen is calm and makes an 8-question job feel endless. The long job has 8 questions, which sits in the 7–9 band at 62.7% completion.

I put up to 3 short questions on a step, in the recruiter's order. A multiline answer and a file each get their own step, because those are the steps people leave. The last step is a review. bad.json comes out as 7 steps. The header says "Step 2 of 4" and a rough time from the median seconds in the sample.

## D2. Prefill

Asking again for the notice period is the complaint in the feedback. Filling it silently is how the salary trap happens: the profile says 95,000, and the long job rejects anything that is not strictly under 90,000.

Only a question with `profile_field` is filled. The value has to match the question (a select value must be one of the options, a number must be an integer). It is labeled "From your profile" and it can be changed. Citizenship is not treated as a work permit. A field with no `profile_field` stays empty.

## D3. When a rule fails

The company never sees an application that fails a rule. Three ways to handle that:

- Say "application sent" anyway. The Talent thinks it went through.
- Block the field and show the threshold ("under 90,000"). That reveals the company's number and invites people to type a passing one.
- On the review step, say what to do next: change the answers that decide it, then send. Do not show the threshold, and do not pretend the application was sent.

I chose the third. `screening.failed` lists those question ids. A missing answer fails the rule, including an optional question. `must_be_below` is strict: 90,000 does not pass a threshold of 90,000. While a rule blocks sending, the primary button says to change the salary and opens that question. It does not look like send and then do nothing. When the answer passes, the button is send again. The threshold stays hidden.

Salary gets one line of context: gross per year, used for matching, and you can change it. If the amount may not fit the job, that same line keeps the context and adds the check, still without the limit. The euro sign sits beside the field. The stored answer and the payload stay a plain integer, such as 95000. English shows €95,000. German shows 95.000 €.

A minimum on a number is different from a screening rule. `bad.json` asks for at least 5 years of React as `min`, so a lower honest number cannot be entered at all. The message gives the range and a way to leave.

## D4. Language and copy

Interface copy follows the language switch: du/dein in German, you/your in English, sentence case, short sentences, no emoji and no exclamation marks in our own text. People are called Talent. In German, more than one person is Talente.

The recruiter's question is shown as written. If that language is not the interface language, a small note says so. The long job is English and still contains "Ab wann könnten Sie bei uns starten?". We do not rewrite "Sie" into "du". We do not translate questions.

The default language is German, then the browser language if nothing was chosen yet. The switch is always visible, and switching it does not clear answers. Numbers use the locale: €95,000 in English, 95.000 € in German. Dates are day-first in both languages: TT.MM.JJJJ in German, DD/MM/YYYY in English. A dot, a slash, or a hyphen all count. On a wide window the calendar stays inside the phone. On a narrow screen it uses the phone's own picker.

Most questions are required, so only the optional ones are marked, in words rather than an asterisk, because DESIGN.md asks for words over symbols.

## D5. Errors

The message says what to do: "Enter a number between 20,000 and 300,000", not "Invalid input". It sits under the field, the border is the error width in `danger-200`, and the text is `danger-300` so it clears AA. The field points at the message with `aria-describedby`, and the message has `role="alert"`. One red signal per field: a 1.5px border plus the message.

The continue button stays enabled when a field is wrong. Tapping it scrolls to the first error and focuses that field. A required field stays quiet until Continue, or until the Talent leaves a field they have typed in. Focusing an empty field does not turn it red.

## D6. Files

The platform accepts PDF, DOCX, PNG, and JPG up to 5 MB. The field says that, shows the chosen file and its size, and says what is wrong when the type or the size does not fit. An empty optional file uses Skip. A required file has no second exit; Leave application is the way out, and the answers stay on this device. The JSON payload is not shown in the flow.

## D7. Motion

A cut between steps does not say whether you went forward or back. FOUNDATIONS.md asks motion to explain what happened, and the only timings it lists are the hover ones: 0.3s ease and 0.2s ease.

Next and Back slide the question group. Forward comes in from the right and the group you left moves off to the left. Back is the reverse. The progress segments ease to the new fill instead of snapping. A validation error, and the screening block on the review step, open and close by height so the fields around them do not jump.

On review, Send application morphs in place: the label fades out, a spinner turns, then a check mark. After that the confirmation screen opens. The last screen lists three short next steps, one after another. The prototype never says what the company does after it has the answers, so those lines stay generic: the company has the answers from the review, the Talent can close the page, and the answers stay on this device.

There is no spring, no bounce, and no scale on press. `prefers-reduced-motion: reduce` makes the slide, the bar, the height change, the send morph, and the next-step list instant.

I did not add formkit/auto-animate, Motion, or a component library. The part I wanted from those is the state change, and the reduced-motion switch. CSS keeps this in the repo, with no extra dependency, and the page stays static.

## Emoji in recruiter text

Emoji are stripped from recruiter text in the interface; the wording is otherwise kept as written.

## Problems in bad.json and how I handled them

- Duplicate `notice_period`: the second question is text and is dropped. The first, a select, is the one that counts, because ids have to be unique.
- `country` is text with `must_be_true`: the rule is ignored, the question stays, and it is still required.
- `typescript_level` has type `rating`: the question is ignored, so it cannot block sending.
- `salary_expectation` has `must_be_below` 65000 and no min or max: the field uses the defaults 0 to 100,000,000, and the screening rule still applies. The threshold is not shown.
- `onsite` is a double negative ("Haben Sie keine Einwände…") and must be true: the words are shown as written, and the answers stay Ja and Nein. "Ja" means "no objection". Easy to misread.
- `driving_license` is required and must be true: it is shown as written. Whether a driver's license belongs on this role is not something the schema can tell us.
- `cover_letter` says PDF only: the schema has no list of allowed types, so the field accepts the platform list (PDF, DOCX, PNG, JPG, up to 5 MB) and the hint says so.
- `react_years` has `min` 5: that is validation, not a screening rule, so 3 years cannot be submitted. The message gives the range and offers a way to leave.
- `tech_stack` allows 10 choices and has 5 options: all of them can be selected. The question is English on a German job, so the interface adds a note when the UI is German.
- Recruiter text uses "Sie": our copy stays "du", and the question is not rewritten.
- A required multiline answer and a required file sit next to other required questions: each heavy question is its own step, the progress stays visible, and the draft is kept in this browser.
- `salutation` offers Herr, Frau, and Divers and is required: no extra option is added, because the config does not have one.
- Unknown extra fields on a question are ignored. The page does not throw and does not show a raw error.

## Desktop frame

The product is the phone flow. From 768px up, that same flow is drawn inside a phone so a wide preview still reads as the mobile screen. Under 768px there is no frame. The phone's pixel sizes are the device drawing, not the spacing scale. Its colors are the tokens that match the spec: `text-300`, `neutrals-100`, and `neutrals-400`. If the window is shorter than the phone, the whole device scales down so it still fits. The app inside the screen scrolls, and the action bar stays at the bottom of that screen.

## Site footer

The public page carries the same thin footer as the other project sites: MIT licensed, GitHub, README, and Built by Denys Sergushkin. It sits under the page, outside the phone drawing, and stays on screen. On a narrow window the Continue bar stays above that footer. The footer is site chrome, so it keeps the atlas wording and does not follow the Talent language switch.

## Left out

A backend and accounts. Real analytics. A draft that follows you to another device. Automatic translation. A dark theme. Decorative motion beyond the step, progress, disclosure, send, and next-step motion in D7. A written design system beyond `tokens.css`. End-to-end tests in every browser.

## How we'd measure it

Not built. If it were:

The bet is that small groups, prefill, and an honest review raise the finish rate without sending the company more applications that do not fit.

Watch finish rate by the question-count bands above, drop-off by question type, and the share of reviews that fail a rule and are then edited into a pass. Also watch how often a prefilled answer is changed, and time to the review step.

Events worth logging: flow opened, step seen, step continued, validation error, review blocked, answer edited, application sent, application left.

A useful comparison on the 7–9 question jobs: groups of three against one question per screen. Finish rate is the main number. The guardrail is the share of applications that pass screening and that recruiters still call a bad fit.

## Open questions

- Should the salary threshold ever be shown? This version hides it, because showing it invites people to type a number that passes.
- Should "at least 5 years of React" be a screening rule instead of a minimum, so a Talent can enter an honest lower number and be told on the review step?
- The cover letter asks for PDF only, and the platform also accepts DOCX, PNG, and JPG. Which list should the field enforce?
- The onsite question is a double negative. Leave it, or ask the company to rewrite it?
- A driver's license is required for a frontend role. Is that intentional?
