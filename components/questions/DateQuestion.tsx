import { useState } from "react";
import type { Messages } from "../../i18n/en";
import { datePlaceholder, formatDateInput, parseDateInput } from "../../lib/format";
import { stripEmoji } from "../../lib/text";
import type { AnswerValue, Locale, Question } from "../../lib/types";
import { describedBy, QuestionFrame } from "./QuestionFrame";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  locale: Locale;
  error?: string;
  hint?: string;
  profileNote?: string;
  languageNote?: string;
  t: Messages;
  onChange: (value: AnswerValue | undefined) => void;
  onIssue: (issue: "invalid" | null) => void;
  onDraft: (raw: string) => void;
};

export function DateQuestion({
  question,
  value,
  locale,
  error,
  hint,
  profileNote,
  languageNote,
  t,
  onChange,
  onIssue,
  onDraft,
}: Props) {
  const iso = typeof value === "string" ? value : "";
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (iso ? formatDateInput(iso, locale) : "");
  function commit(raw: string, finish: boolean) {
    const parsed = parseDateInput(raw, locale);
    if (parsed.ok) {
      onIssue(null);
      onChange(parsed.value);
      if (finish) setDraft(null);
      return;
    }
    onChange(undefined);
    if (parsed.reason === "empty") {
      onIssue(null);
      if (finish) setDraft(null);
      return;
    }
    onIssue(finish || parsed.reason === "invalid" ? "invalid" : null);
  }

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
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={datePlaceholder(locale)}
        value={shown}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(question.id, Boolean(hint), Boolean(error))}
        onChange={(event) => {
          setDraft(event.target.value);
          onDraft(event.target.value);
          commit(event.target.value, false);
        }}
        onBlur={(event) => commit(event.target.value, true)}
      />
    </QuestionFrame>
  );
}
