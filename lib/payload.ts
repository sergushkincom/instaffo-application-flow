import { isFileMeta } from "./file";
import { failedRuleIds } from "./screening";
import type { AnswerValue, Answers, Job, Payload, Question } from "./types";

export function isAnswered(question: Question, value: AnswerValue | undefined): boolean {
  if (value == null) return false;
  switch (question.type) {
    case "text":
    case "date":
      return typeof value === "string" && value.trim() !== "";
    case "numeric":
      return typeof value === "number" && Number.isInteger(value);
    case "boolean":
      return typeof value === "boolean";
    case "file":
      return isFileMeta(value);
    case "select":
      if ((question.maxChoices ?? 1) > 1) {
        return Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string");
      }
      return typeof value === "string" && value.length > 0;
    default:
      return false;
  }
}

// Multi-select uses `values`. Everything else uses `value`.
// Optional questions with no answer are left out. Failed rule ids stay in flow order.
export function buildPayload(job: Job, answers: Answers): Payload {
  const list: Payload["answers"] = [];
  for (const question of job.questions) {
    const value = answers[question.id];
    if (!isAnswered(question, value) || value == null) continue;
    if (question.type === "select" && (question.maxChoices ?? 1) > 1 && Array.isArray(value)) {
      list.push({ id: question.id, values: value });
      continue;
    }
    if (question.type === "text" && typeof value === "string") {
      list.push({ id: question.id, value: value.trim() });
      continue;
    }
    if (Array.isArray(value)) continue;
    list.push({ id: question.id, value });
  }
  const failed = failedRuleIds(job, answers);
  return {
    job_id: job.id,
    answers: list,
    screening: { passed: failed.length === 0, failed },
  };
}
