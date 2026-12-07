export type Locale = "de" | "en";

export type QuestionType = "text" | "date" | "boolean" | "numeric" | "select" | "file";

export type Option = {
  label: string;
  value: string;
};

export type FileMeta = {
  content_type: string;
  file_name: string;
  size_bytes: number;
};

export type AnswerValue = string | number | boolean | string[] | FileMeta;

export type Answers = Record<string, AnswerValue>;

export type Question = {
  type: QuestionType;
  id: string;
  question: string;
  required: boolean;
  profileField?: string;
  multiline?: boolean;
  minDate?: string;
  maxDate?: string;
  min?: number;
  max?: number;
  options?: Option[];
  maxChoices?: number;
  mustBeAtLeast?: number;
  mustBeBelow?: number;
  mustBeTrue?: boolean;
};

export type Job = {
  id: string;
  title: string;
  company: string;
  language: Locale;
  questions: Question[];
};

export type Profile = {
  first_name?: string;
  notice_period?: string;
  salary_expectation?: { amount?: number };
  location?: { city?: string };
  languages?: { language?: string; level?: string }[];
  years_of_experience?: number;
  updated_at?: string;
};

export type Phase =
  | { type: "step"; index: number }
  | { type: "review" }
  | { type: "sent" }
  | { type: "left" };

export type Draft = {
  answers: Answers;
  phase: Phase;
  leftFrom?: { type: "step"; index: number } | { type: "review" };
};

export type PayloadAnswer =
  | { id: string; value: string | number | boolean | FileMeta }
  | { id: string; values: string[] };

export type Payload = {
  job_id: string;
  answers: PayloadAnswer[];
  screening: {
    passed: boolean;
    failed: string[];
  };
};

export type FieldError =
  | { code: "required" }
  | { code: "whole_number" }
  | { code: "invalid_number" }
  | { code: "range"; min: number; max: number; atLeast: boolean }
  | { code: "date_min"; date: string }
  | { code: "date_max"; date: string }
  | { code: "invalid_date" }
  | { code: "file_type" }
  | { code: "file_size" }
  | { code: "max_choices"; max: number };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
