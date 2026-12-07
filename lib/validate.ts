import { resolveDateBound } from "./format";
import { isAnswered } from "./payload";
import type { AnswerValue, FieldError, Question } from "./types";

export type AnswerExtras = {
  numericIssue?: "decimal" | "invalid" | null;
  fileIssue?: "file_type" | "file_size" | null;
  dateIssue?: "invalid" | null;
};

// A minimum above 0 can block an honest answer. bad.json asks for at least 5 years of React.
// That is validation, not a screening rule: a lower number cannot be submitted.
export function validateAnswer(
  question: Question,
  value: AnswerValue | undefined,
  extras: AnswerExtras,
  today: string,
): FieldError | null {
  if (question.type === "numeric") {
    if (extras.numericIssue === "decimal") return { code: "whole_number" };
    if (extras.numericIssue === "invalid") return { code: "invalid_number" };
  }
  if (question.type === "file") {
    if (extras.fileIssue === "file_type") return { code: "file_type" };
    if (extras.fileIssue === "file_size") return { code: "file_size" };
  }
  if (question.type === "date" && extras.dateIssue === "invalid") return { code: "invalid_date" };
  if (!isAnswered(question, value)) {
    return question.required ? { code: "required" } : null;
  }
  if (question.type === "numeric" && typeof value === "number") {
    const min = question.min ?? 0;
    const max = question.max ?? 100_000_000;
    if (value < min || value > max) {
      return { code: "range", min, max, atLeast: value < min && min > 0 };
    }
  }
  if (question.type === "date" && typeof value === "string") {
    if (!isIsoDate(value.trim())) return { code: "invalid_date" };
    const min = resolveDateBound(question.minDate, today);
    const max = resolveDateBound(question.maxDate, today);
    if (min && value < min) return { code: "date_min", date: min };
    if (max && value > max) return { code: "date_max", date: max };
  }
  if (question.type === "select" && Array.isArray(value) && value.length > (question.maxChoices ?? 1)) {
    return { code: "max_choices", max: question.maxChoices ?? 1 };
  }
  return null;
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
