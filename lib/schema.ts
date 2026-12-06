import type { Job, Question, QuestionType } from "./types";
import { isRecord } from "./types";

const KNOWN = new Set<QuestionType>(["text", "date", "boolean", "numeric", "select", "file"]);

// Recruiter configs are messy. Keep a question only when the type is known,
// and only the first question for an id. A rule on the wrong type is dropped.
// The question stays. "today" is kept as a word and resolved when the person answers,
// so the minimum does not freeze at build time.
export function parseJob(input: unknown): Job {
  const raw = isRecord(input) ? input : {};
  const seen = new Set<string>();
  const questions: Question[] = [];
  const list = Array.isArray(raw.questions) ? raw.questions : [];
  for (const item of list) {
    const question = parseQuestion(item, seen);
    if (question) questions.push(question);
  }
  return {
    id: typeof raw.id === "string" ? raw.id : "",
    title: typeof raw.title === "string" ? raw.title : "",
    company: typeof raw.company === "string" ? raw.company : "",
    language: raw.language === "de" ? "de" : "en",
    questions,
  };
}

function parseQuestion(input: unknown, seen: Set<string>): Question | null {
  if (!isRecord(input)) return null;
  const id = input.id;
  if (typeof id !== "string" || id.length === 0) return null;
  if (seen.has(id)) return null;
  seen.add(id);

  const type = input.type;
  if (typeof type !== "string" || !KNOWN.has(type as QuestionType)) return null;
  if (typeof input.question !== "string") return null;

  const question: Question = {
    type: type as QuestionType,
    id,
    question: input.question,
    required: input.required === true,
  };

  if (typeof input.profile_field === "string" && input.profile_field.length > 0) {
    question.profileField = input.profile_field;
  }

  if (question.type === "text") {
    question.multiline = input.multiline === true;
  }

  if (question.type === "date") {
    const min = dateBound(input.min);
    const max = dateBound(input.max);
    if (min) question.minDate = min;
    if (max) question.maxDate = max;
  }

  if (question.type === "numeric") {
    question.min = integerOr(input.min, 0);
    question.max = integerOr(input.max, 100_000_000);
    if (isInteger(input.must_be_at_least)) question.mustBeAtLeast = input.must_be_at_least;
    if (isInteger(input.must_be_below)) question.mustBeBelow = input.must_be_below;
  }

  if (question.type === "boolean" && input.must_be_true === true) {
    question.mustBeTrue = true;
  }

  if (question.type === "select") {
    question.options = parseOptions(input.options);
    question.maxChoices = positiveInt(input.max_choices) ?? 1;
  }

  return question;
}

function parseOptions(value: unknown): Question["options"] {
  if (!Array.isArray(value)) return [];
  const options: { label: string; value: string }[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    if (typeof item.label !== "string" || typeof item.value !== "string") continue;
    options.push({ label: item.label, value: item.value });
  }
  return options;
}

function dateBound(value: unknown): string | undefined {
  if (value === "today") return "today";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return undefined;
}

function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

function integerOr(value: unknown, fallback: number): number {
  return isInteger(value) ? value : fallback;
}

function positiveInt(value: unknown): number | undefined {
  if (isInteger(value) && value >= 1) return value;
  return undefined;
}
