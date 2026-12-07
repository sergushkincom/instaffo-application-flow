import type { KeyboardEvent } from "react";
import type { Messages } from "../../i18n/en";
import { stripEmoji } from "../../lib/text";
import type { AnswerValue, Question } from "../../lib/types";
import { Icon } from "../Icon";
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

export function SelectQuestion({ question, value, error, hint, profileNote, languageNote, t, heading, onChange }: Props) {
  const max = question.maxChoices ?? 1;
  const multiple = max > 1;
  const selected = multiple && Array.isArray(value) ? value : [];
  const single = !multiple && typeof value === "string" ? value : "";
  const atMax = multiple && selected.length >= max;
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
    if (selected.length >= max) return;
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
      heading={heading}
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
              className={multiple ? "choice choice-multi" : "choice"}
              aria-checked={checked}
              disabled={disabled}
              onClick={() => choose(option.value)}
            >
              {multiple ? (
                <span className={checked ? "tick is-on" : "tick"} aria-hidden="true">
                  {checked ? <Icon name="check" /> : null}
                </span>
              ) : null}
              <span className="choice-label">
                {option.label}
                {disabled ? <span className="choice-note">{t.maxReached(max)}</span> : null}
              </span>
              {!multiple && checked ? (
                <Icon name="check" className="choice-check" />
              ) : null}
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
