import { useEffect, useRef, useState } from "react";
import type { Messages } from "../../i18n/en";
import { CalendarPopover } from "../CalendarPopover";
import { Icon } from "../Icon";
import { datePlaceholder, formatDate, formatDateInput, maskDateInput, parseDateInput } from "../../lib/format";
import { stripEmoji } from "../../lib/text";
import type { AnswerValue, Locale, Question } from "../../lib/types";
import { describedBy, QuestionFrame } from "./QuestionFrame";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  locale: Locale;
  today: string;
  error?: string;
  hint?: string;
  profileNote?: string;
  languageNote?: string;
  t: Messages;
  onChange: (value: AnswerValue | undefined) => void;
  heading?: boolean;
  onIssue: (issue: "invalid" | null) => void;
  onDraft: (raw: string) => void;
};

export function DateQuestion({
  question,
  value,
  locale,
  today,
  error,
  hint,
  profileNote,
  languageNote,
  t,
  heading,
  onChange,
  onIssue,
  onDraft,
}: Props) {
  const nativeRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const iso = typeof value === "string" ? value : "";
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (iso ? formatDateInput(iso, locale) : "");
  const parsed = parseDateInput(shown, locale);

  function commit(raw: string, finish: boolean) {
    const next = parseDateInput(raw, locale);
    if (next.ok) {
      onIssue(null);
      onChange(next.value);
      if (finish) setDraft(null);
      return;
    }
    onChange(undefined);
    if (next.reason === "empty") {
      onIssue(null);
      if (finish) setDraft(null);
      return;
    }
    onIssue(finish || next.reason === "invalid" ? "invalid" : null);
  }

  function choose(next: string) {
    setDraft(null);
    onDraft(next ? formatDateInput(next, locale) : "");
    onIssue(null);
    onChange(next || undefined);
    setOpen(false);
    fieldRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      const target = event.target;
      const field = fieldRef.current?.parentElement;
      if (target instanceof Node && field?.contains(target)) return;
      setOpen(false);
      fieldRef.current?.focus();
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function openPicker() {
    const framed = window.matchMedia("(min-width: 768px)").matches;
    if (framed) {
      setOpen((current) => !current);
      return;
    }
    const picker = nativeRef.current;
    if (!picker) return;
    try {
      picker.showPicker();
    } catch {
      picker.focus();
      picker.click();
    }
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
      heading={heading}
    >
      <div className="date-field">
        <input
          ref={fieldRef}
          id={question.id}
          className={error ? "control is-error" : "control"}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={datePlaceholder(locale)}
          value={shown}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [
              parsed.ok ? `${question.id}-spoken` : null,
              describedBy(question.id, Boolean(hint), Boolean(error)),
            ]
              .filter(Boolean)
              .join(" ") || undefined
          }
          onChange={(event) => {
            const masked = maskDateInput(event.target.value, locale);
            setDraft(masked);
            onDraft(masked);
            commit(masked, false);
          }}
          onBlur={(event) => commit(event.target.value, true)}
        />
        <button type="button" className="date-open" aria-label={t.openCalendar} aria-expanded={open} onClick={openPicker}>
          <Icon name="calendar_today" />
        </button>
        {open ? (
          <CalendarPopover
            today={today}
            value={iso}
            locale={locale}
            onPick={choose}
            onClose={() => {
              setOpen(false);
              fieldRef.current?.focus();
            }}
          />
        ) : null}
        <input
          ref={nativeRef}
          className="date-native"
          type="date"
          tabIndex={-1}
          min={today}
          value={iso}
          aria-hidden="true"
          onChange={(event) => choose(event.target.value)}
        />
      </div>
      {parsed.ok ? (
        <p id={`${question.id}-spoken`} className="date-spoken">
          {formatDate(parsed.value, locale)}
        </p>
      ) : null}
    </QuestionFrame>
  );
}
