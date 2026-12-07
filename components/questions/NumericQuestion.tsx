import type { Messages } from "../../i18n/en";
import { stripEmoji } from "../../lib/text";
import type { Question } from "../../lib/types";
import { describedBy, QuestionFrame } from "./QuestionFrame";

type Props = {
  question: Question;
  raw: string;
  currency?: "before" | "after";
  error?: string;
  hint?: string;
  profileNote?: string;
  warn?: string;
  languageNote?: string;
  t: Messages;
  onChange: (raw: string) => void;
  heading?: boolean;
  onFocus: () => void;
  onBlur: () => void;
};

export function NumericQuestion({
  question,
  raw,
  currency,
  error,
  hint,
  profileNote,
  warn,
  languageNote,
  t,
  heading,
  onChange,
  onFocus,
  onBlur,
}: Props) {
  const described = [describedBy(question.id, Boolean(hint), Boolean(error)), warn ? `${question.id}-fit` : null]
    .filter(Boolean)
    .join(" ");
  const input = (
    <input
      id={question.id}
      className={error ? "control is-error" : "control"}
      inputMode="numeric"
      autoComplete="off"
      value={raw}
      aria-invalid={error ? true : undefined}
      aria-describedby={described || undefined}
      onChange={(event) => onChange(event.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  );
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
      heading={heading}
    >
      {currency ? (
        <div className={currency === "before" ? "money money-before" : "money money-after"}>
          {currency === "before" ? (
            <span className="affix" aria-hidden="true">
              €
            </span>
          ) : null}
          {input}
          {currency === "after" ? (
            <span className="affix" aria-hidden="true">
              €
            </span>
          ) : null}
        </div>
      ) : (
        input
      )}
      {warn ? (
        <p id={`${question.id}-fit`} className="hint-soft">
          {warn}
        </p>
      ) : null}
    </QuestionFrame>
  );
}
