# Instaffo Senior Product Design Engineer: Take-Home Challenge

Mock data for the take-home challenge. **Start with the brief:** [Take-home challenge brief](https://docs.google.com/document/d/1vdAW9esHYAB-Y9Yw277cfglBVf7c7VeA7GPnzGOpBzY/edit)

Everything here is sample data, not real Instaffo data.

| File                                        | What it is                                                                                                          |
| :------------------------------------------ | :------------------------------------------------------------------------------------------------------------------ |
| `README.md`                                 | This file: question schema, answer format, screening rules                                                          |
| `profile.json`                              | What Instaffo already knows about the candidate                                                                     |
| `jobs/short.json`, `jobs/long.json`         | Two clean job configs                                                                                               |
| `jobs/bad.json`                             | A messy config, as recruiters sometimes write them. Build for it too and document your decisions in `DECISIONS.md`. |
| `DESIGN.md`, `FOUNDATIONS.md`, `tokens.css` | Our design foundations: voice and tone, tokens. Start with `DESIGN.md`.                                             |
| `data/`                                     | Sample analytics and feedback from a similar flow                                                                   |

## Job config

Each file in `jobs/` is one job with the questions the company asks:

```json
{
  "id": "job-long",
  "title": "Senior Frontend Engineer",
  "company": "Nordlicht Software GmbH",
  "language": "en",
  "questions": [
    {
      "type": "numeric",
      "id": "salary_expectation",
      "question": "What is your yearly salary expectation in EUR?",
      "required": true,
      "profile_field": "salary_expectation",
      "must_be_below": 90000
    }
  ]
}
```

`language` (`de` or `en`) is the language the recruiter wrote the questions in.

Questions are shown in array order unless you decide otherwise.

## Questions

Every question has:

| Field           | Required | Description                                                  |
| :-------------- | :------- | :----------------------------------------------------------- |
| `type`          | yes      | One of the types below                                       |
| `id`            | yes      | Unique within the job. Used as the key in the answer payload |
| `question`      | yes      | Text shown to the candidate, max 255 characters              |
| `required`      | no       | Default `false`                                              |
| `profile_field` | no       | The profile already holds this answer. See `profile.json`    |

## Types

| Type      | Options                                                               | Answer value                                                                                       |
| :-------- | :-------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- |
| `text`    | `multiline` (default `false`)                                         | String                                                                                             |
| `date`    | `min`, `max`: `YYYY-MM-DD` or `"today"`. Inclusive                    | String, `YYYY-MM-DD`                                                                               |
| `boolean` |                                                                       | `true` or `false`                                                                                  |
| `numeric` | `min` (default 0), `max` (default 100000000). Integers only           | Integer                                                                                            |
| `select`  | `options`: array of `{ "label", "value" }`. `max_choices` (default 1) | `max_choices` 1: the selected option `value` as a string. Above 1: array of selected option values |
| `file`    |                                                                       | File object, see below                                                                             |

`max_choices` can be equal to or higher than the number of options. Then all options can be selected.

## Profile fields

| `profile_field`       | Where in `profile.json`                    |
| :-------------------- | :----------------------------------------- |
| `notice_period`       | `notice_period`                            |
| `salary_expectation`  | `salary_expectation.amount`                |
| `city`                | `location.city`                            |
| `german_level`        | `languages`, entry with `"language": "de"` |
| `english_level`       | `languages`, entry with `"language": "en"` |
| `years_of_experience` | `years_of_experience`                      |

## Screening rules

A company can reject candidates automatically with a rule on a question:

| Rule               | Allowed on | Passes when                 | Example                                             |
| :----------------- | :--------- | :-------------------------- | :-------------------------------------------------- |
| `must_be_at_least` | `numeric`  | answer >= threshold         | Threshold 3: 3 and 4 pass, 2 fails                  |
| `must_be_below`    | `numeric`  | answer < threshold (strict) | Threshold 90000: 85000 passes, 90000 and 95000 fail |
| `must_be_true`     | `boolean`  | answer is `true`            | `"must_be_true": true`                              |

The rule value is the threshold for the numeric rules and `true` for `must_be_true`. A missing answer fails the rule.

## Validation

Job configs are written by recruiters and are not always clean. `jobs/bad.json` breaks these rules on purpose. Build for it like the other two jobs: the flow must load it without crashing or showing raw errors. In `DECISIONS.md`, write which problems you see and what your flow does with each.

- Question IDs must be unique. On duplicates, only the first question counts.
- A screening rule on a type it is not allowed on is ignored.
- A question with an unknown `type` is ignored.

## Answer payload

This is what the company receives when a candidate applies. You don't need to produce it; use it to understand what the company needs from each answer.

The example mixes questions from several jobs to show every value shape.

```json
{
  "job_id": "job-long",
  "answers": [
    { "id": "notice_period", "value": "3_months" },
    { "id": "salary_expectation", "value": 85000 },
    { "id": "eu_work_permit", "value": true },
    { "id": "focus_areas", "values": ["frontend", "design_systems"] },
    {
      "id": "cover_letter",
      "value": {
        "content_type": "application/pdf",
        "file_name": "cover_letter.pdf",
        "size_bytes": 48211
      }
    }
  ],
  "screening": { "passed": false, "failed": ["salary_expectation"] }
}
```

- Multi-select answers use `values` (array). All other answers use `value`.
- Numbers and booleans are JSON numbers and booleans, not strings.
- Files: the payload holds the file's details, not its content. `size_bytes` is the file size in bytes. Accept PDF, DOCX, PNG and JPG up to 5 MB.
- Answers taken from the profile are part of the payload like any other answer.
- Leave out optional questions that have no answer.
- `screening.failed` lists the IDs of all questions whose rule failed. `passed` is `true` when the list is empty.
- The order of `answers` and `screening.failed` does not matter.
