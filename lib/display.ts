import { formatDate, formatFileSize, formatInteger, formatMoney } from "./format";
import { isFileMeta } from "./file";
import { isAnswered } from "./payload";
import type { AnswerValue, Locale, Question } from "./types";

export function formatAnswer(
  question: Question,
  value: AnswerValue | undefined,
  locale: Locale,
  labels: { yes: string; no: string; empty: string },
): string {
  if (!isAnswered(question, value) || value == null) return labels.empty;
  if (question.type === "boolean") return value === true ? labels.yes : labels.no;
  if (question.type === "numeric" && typeof value === "number") {
    if (question.profileField === "salary_expectation" || question.id === "salary_expectation") {
      return formatMoney(value, locale);
    }
    return formatInteger(value, locale);
  }
  if (question.type === "select") {
    const options = question.options ?? [];
    const labelFor = (optionValue: string) => options.find((option) => option.value === optionValue)?.label ?? optionValue;
    if (Array.isArray(value)) return value.map((item) => labelFor(item)).join(", ");
    if (typeof value === "string") return labelFor(value);
  }
  if (question.type === "file" && isFileMeta(value)) {
    return `${value.file_name} (${formatFileSize(value.size_bytes, locale)})`;
  }
  if (question.type === "date" && typeof value === "string") return formatDate(value, locale);
  if (typeof value === "string") return value.trim();
  return labels.empty;
}
