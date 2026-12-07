import type { KeyboardEvent } from "react";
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
  heading?: boolean;
  onChange: (value: AnswerValue | undefined) => void;
};

export function BooleanQuestion({ question, value, error, hint, profileNote, languageNote, t, heading, onChange }: Props) {
  const described = describedBy(question.id, Boolean(hint), Boolean(error));
  return (
    <QuestionFrame
      id={question.id}
      label={stripEmoji(question.question)}
      required={question.required}
      t={t}
      profileNote={profileNote}
      languageNote={languageNote}
      hint={hint}
      error={error}
      heading={heading}
    >
      <div
        id={question.id}
        role="radiogroup"
        className={error ? "choice-list yesno is-error" : "choice-list yesno"}
        aria-labelledby={`${question.id}-label`}
        aria-describedby={described}
        aria-invalid={error ? true : undefined}
        onKeyDown={moveRadio}
      >
        <button type="button" role="radio" className="choice" aria-checked={value === true} onClick={() => onChange(true)}>
          {t.yes}
        </button>
        <button type="button" role="radio" className="choice" aria-checked={value === false} onClick={() => onChange(false)}>
          {t.no}
        </button>
      </div>
    </QuestionFrame>
  );
}

function moveRadio(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
    return;
  }
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
  const index = buttons.indexOf(event.target as HTMLButtonElement);
  if (index < 0) return;
  event.preventDefault();
  const direction = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
  const next = buttons[(index + direction + buttons.length) % buttons.length];
  next.focus();
  next.click();
}
