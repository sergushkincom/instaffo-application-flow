import { formatDate, formatInteger } from "../lib/format";
import type { FieldError, Locale, Question } from "../lib/types";
import { de } from "./de";
import { en, type Messages } from "./en";

export function copy(locale: Locale): Messages {
  return locale === "de" ? de : en;
}

export function messageFor(locale: Locale, error: FieldError, question: Question): string {
  const t = copy(locale);
  switch (error.code) {
    case "required":
      if (question.type === "numeric") return t.errors.requiredNumber;
      if (question.type === "boolean") return t.errors.requiredBoolean;
      if (question.type === "date") return t.errors.requiredDate;
      if (question.type === "file") return t.errors.requiredFile;
      if (question.type === "select" && (question.maxChoices ?? 1) > 1) return t.errors.requiredMulti;
      if (question.type === "select") return t.errors.requiredSelect;
      return t.errors.requiredText;
    case "whole_number":
      return t.errors.wholeNumber;
    case "invalid_number":
      return t.errors.invalidNumber;
    case "range": {
      const min = formatInteger(error.min, locale);
      const max = formatInteger(error.max, locale);
      return error.atLeast ? t.errors.rangeOrLeave(min, max) : t.errors.range(min, max);
    }
    case "date_min":
      return t.errors.dateMin(formatDate(error.date, locale));
    case "date_max":
      return t.errors.dateMax(formatDate(error.date, locale));
    case "invalid_date":
      return t.errors.invalidDate;
    case "file_type":
      return t.errors.fileType;
    case "file_size":
      return t.errors.fileSize;
    case "max_choices":
      return t.errors.maxChoices(error.max);
  }
}
