import type { Answers, Job, Question } from "./types";

// A missing answer fails the rule. must_be_below is strict: 90000 does not pass 90000.
// Rules that schema.ts dropped are not checked here.
export function failedRuleIds(job: Job, answers: Answers): string[] {
  const failed: string[] = [];
  for (const question of job.questions) {
    const value = answers[question.id];
    if (question.mustBeBelow != null) {
      if (typeof value !== "number" || !(value < question.mustBeBelow)) failed.push(question.id);
      continue;
    }
    if (question.mustBeAtLeast != null) {
      if (typeof value !== "number" || !(value >= question.mustBeAtLeast)) failed.push(question.id);
      continue;
    }
    if (question.mustBeTrue) {
      if (value !== true) failed.push(question.id);
    }
  }
  return failed;
}

// A hint only. The threshold stays hidden. Empty answers are a validation problem, not this hint.
export function salaryMayNotFit(question: Question, value: unknown): boolean {
  const isSalary = question.id === "salary_expectation" || question.profileField === "salary_expectation";
  if (!isSalary || typeof value !== "number") return false;
  if (question.mustBeBelow != null && !(value < question.mustBeBelow)) return true;
  if (question.mustBeAtLeast != null && !(value >= question.mustBeAtLeast)) return true;
  return false;
}
