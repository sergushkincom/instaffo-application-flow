import type { Answers, AnswerValue, Job, Profile, Question } from "./types";

// D2. Only an explicit profile_field is filled in.
// Citizenship is not treated as a work permit, and an unknown field is left empty.
export function prefillAnswer(question: Question, profile: Profile): AnswerValue | undefined {
  if (!question.profileField) return undefined;
  const raw = profileRaw(question.profileField, profile);
  if (raw === undefined) return undefined;
  if (question.type === "select") {
    if (typeof raw !== "string") return undefined;
    if (!question.options?.some((option) => option.value === raw)) return undefined;
    return raw;
  }
  if (question.type === "numeric") return typeof raw === "number" ? raw : undefined;
  if (question.type === "text") return typeof raw === "string" ? raw : undefined;
  return undefined;
}

export function prefillAll(job: Job, profile: Profile): Answers {
  const answers: Answers = {};
  for (const question of job.questions) {
    const value = prefillAnswer(question, profile);
    if (value !== undefined) answers[question.id] = value;
  }
  return answers;
}

function profileRaw(field: string, profile: Profile): string | number | undefined {
  switch (field) {
    case "notice_period":
      return typeof profile.notice_period === "string" ? profile.notice_period : undefined;
    case "salary_expectation": {
      const amount = profile.salary_expectation?.amount;
      return typeof amount === "number" && Number.isInteger(amount) ? amount : undefined;
    }
    case "city":
      return typeof profile.location?.city === "string" ? profile.location.city : undefined;
    case "german_level":
      return languageLevel(profile, "de");
    case "english_level":
      return languageLevel(profile, "en");
    case "years_of_experience":
      return typeof profile.years_of_experience === "number" && Number.isInteger(profile.years_of_experience)
        ? profile.years_of_experience
        : undefined;
    default:
      return undefined;
  }
}

function languageLevel(profile: Profile, code: string): string | undefined {
  const level = profile.languages?.find((entry) => entry.language === code)?.level;
  return typeof level === "string" ? level : undefined;
}
