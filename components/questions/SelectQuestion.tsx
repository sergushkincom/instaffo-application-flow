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
  onChange: (value: AnswerValue | undefined) => void;
};

export function SelectQuestion({ question, value, error, hint, profileNote, languageNote, t, onChange }: Props) {
  const multiple = (question.maxChoices ?? 1) > 1;
  const selected = multiple && Array.isArray(value) ? value : [];
  const single = !multiple && typeof value === "string" ? value : "";
  const atMax = multiple && selected.length >= (question.maxChoices ?? 1);
  const described = describedBy(question.id, Boolean(hint), Boolean(error));

  function choose(optionValue: string) {
    if (!multiple) {
      if (single === optionValue && !question.required) onChange(undefined);
      else onChange(optionValue);
      return;
    }
    if (selected.includes(optionValue)) {
      const next = selected.filter((item) => item !== optionValue);
      onChange(next.length === 0 ? undefined : next);
      return;
    }
    if (selected.length >= (question.maxChoices ?? 1)) return;
    onChange([...selected, optionValue]);
  }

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
    >
      <div
        id={question.id}
        role={multiple ? "group" : "radiogroup"}
        className={error ? "choice-list is-error" : "choice-list"}
        aria-labelledby={`${question.id}-label`}
        aria-describedby={described}
        aria-invalid={error ? true : undefined}
        onKeyDown={multiple ? moveCheckbox : moveRadio}
      >
        {(question.options ?? []).map((option) => {
          const checked = multiple ? selected.includes(option.value) : single === option.value;
          const disabled = multiple && atMax && !checked;
          return (
            <button
              key={option.value}
              type="button"
              role={multiple ? "checkbox" : "radio"}
              className="choice"
              aria-checked={checked}
              disabled={disabled}
              onClick={() => choose(option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </QuestionFrame>
  );
}

function moveRadio(event: KeyboardEvent<HTMLDivElement>) {
  move(event, true);
}

function moveCheckbox(event: KeyboardEvent<HTMLDivElement>) {
  move(event, false);
}

function move(event: KeyboardEvent<HTMLDivElement>, selectOnMove: boolean) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
    return;
  }
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
  const index = buttons.indexOf(event.target as HTMLButtonElement);
  if (index < 0) return;
  event.preventDefault();
  const direction = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
  const next = buttons[(index + direction + buttons.length) % buttons.length];
  next.focus();
  if (selectOnMove) next.click();
}
