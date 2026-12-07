import type { ChangeEvent } from "react";
import type { Messages } from "../../i18n/en";
import { stripEmoji } from "../../lib/text";
import type { AnswerValue, Question } from "../../lib/types";
import { describedBy, QuestionFrame } from "./QuestionFrame";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  error?: string;
  hint?: string;
  profileNote?: string;
  languageNote?: string;
  t: Messages;
  onChange: (value: AnswerValue | undefined) => void;
};

export function TextQuestion({ question, value, error, hint, profileNote, languageNote, t, onChange }: Props) {
  const text = typeof value === "string" ? value : "";
  const shared = {
    id: question.id,
    className: error ? "control is-error" : "control",
    value: text,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy(question.id, Boolean(hint), Boolean(error)),
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onChange(event.target.value === "" ? undefined : event.target.value);
    },
  };
  return (
    <QuestionFrame
      id={question.id}
      label={stripEmoji(question.question)}
      labelFor={question.id}
      required={question.required}
      t={t}
      profileNote={profileNote}
      languageNote={languageNote}
      hint={hint}
      error={error}
    >
      {question.multiline ? <textarea {...shared} rows={6} /> : <input {...shared} type="text" />}
    </QuestionFrame>
  );
}
