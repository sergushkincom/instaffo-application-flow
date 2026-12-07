import type { Messages } from "../../i18n/en";
import { resolveDateBound } from "../../lib/format";
import { stripEmoji } from "../../lib/text";
import type { AnswerValue, Question } from "../../lib/types";
import { describedBy, QuestionFrame } from "./QuestionFrame";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  today: string;
  error?: string;
  hint?: string;
  profileNote?: string;
  languageNote?: string;
  t: Messages;
  onChange: (value: AnswerValue | undefined) => void;
};

export function DateQuestion({ question, value, today, error, hint, profileNote, languageNote, t, onChange }: Props) {
  const current = typeof value === "string" ? value : "";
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
      <input
        id={question.id}
        className={error ? "control is-error" : "control"}
        type="date"
        value={current}
        min={resolveDateBound(question.minDate, today)}
        max={resolveDateBound(question.maxDate, today)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(question.id, Boolean(hint), Boolean(error))}
        onChange={(event) => onChange(event.target.value === "" ? undefined : event.target.value)}
      />
    </QuestionFrame>
  );
}
