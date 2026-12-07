"use client";

import { useEffect, useMemo, useState } from "react";
import { copy, messageFor } from "../i18n";
import type { Messages } from "../i18n/en";
import { buildPayload } from "../lib/payload";
import { prefillAll, prefillAnswer } from "../lib/prefill";
import { sanitizeDraft } from "../lib/draft";
import { formatInteger, formatProfileMonth, parseIntegerInput, todayISO } from "../lib/format";
import { salaryMayNotFit } from "../lib/screening";
import { detectQuestionLanguage, stripEmoji } from "../lib/text";
import { estimateMinutes, groupQuestions, stepProgress } from "../lib/steps";
import { validateAnswer } from "../lib/validate";
import type { Answers, AnswerValue, Draft, FieldError, Job, Locale, Phase, Profile, Question } from "../lib/types";
import { isRecord } from "../lib/types";
import { BooleanQuestion } from "./questions/BooleanQuestion";
import { DateQuestion } from "./questions/DateQuestion";
import { FileQuestion } from "./questions/FileQuestion";
import { NumericQuestion } from "./questions/NumericQuestion";
import { SelectQuestion } from "./questions/SelectQuestion";
import { TextQuestion } from "./questions/TextQuestion";
import { Review } from "./Review";
import { Result } from "./Result";

const DRAFT_KEY = "instaffo-draft";
const LANG_KEY = "instaffo-lang";

type Props = {
  jobs: Job[];
  profile: Profile;
};

export function Flow({ jobs, profile }: Props) {
  const [jobId, setJobId] = useState(jobs[0]?.id ?? "");
  const [lang, setLang] = useState<Locale>("de");
  const [ready, setReady] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [numericRaw, setNumericRaw] = useState<Record<string, string>>({});
  const [numericIssue, setNumericIssue] = useState<Record<string, "decimal" | "invalid">>({});
  const [fileIssue, setFileIssue] = useState<Record<string, "file_type" | "file_size">>({});
  const [attempted, setAttempted] = useState(false);
  const [reviewEditIndex, setReviewEditIndex] = useState<number | null>(null);

  const job = jobs.find((item) => item.id === jobId) ?? jobs[0];
  const t = copy(lang);
  const groups = useMemo(() => groupQuestions(job?.questions ?? []), [job]);
  const stored = job ? drafts[job.id] : undefined;
  const answers = stored?.answers ?? (job ? prefillAll(job, profile) : {});
  const phase: Phase = stored?.phase ?? { type: "step", index: 0 };
  const minutes = estimateMinutes(job?.questions ?? []);
  const today = todayISO();
  const payload = job ? buildPayload(job, answers) : null;

  useEffect(() => {
    const storedLang = localStorage.getItem(LANG_KEY);
    if (storedLang === "de" || storedLang === "en") setLang(storedLang);
    else if (!navigator.language.toLowerCase().startsWith("de")) setLang("en");

    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (isRecord(parsed)) {
          const clean: Record<string, Draft> = {};
          for (const item of jobs) {
            const safe = sanitizeDraft(parsed[item.id], item);
            if (safe) clean[item.id] = safe;
          }
          setDrafts(clean);
        }
      } catch {
        // A broken draft should not block the form.
      }
    }
    setReady(true);
  }, [jobs]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
  }, [drafts, ready]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
    if (job) document.title = `${job.title} · ${t.send}`;
  }, [lang, ready, job, t.send]);

  const phaseKey = phase.type === "step" ? `step-${phase.index}` : phase.type;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [jobId, phaseKey]);

  if (!job || !payload) return null;

  function setAnswer(id: string, value: AnswerValue | undefined) {
    setDrafts((prev) => {
      const current = prev[job.id] ?? { answers: { ...prefillAll(job, profile) }, phase: { type: "step", index: 0 } };
      const next = { ...current.answers };
      if (value === undefined || (Array.isArray(value) && value.length === 0)) delete next[id];
      else next[id] = value;
      return { ...prev, [job.id]: { ...current, answers: next } };
    });
  }

  function setPhase(next: Phase) {
    setAttempted(false);
    setDrafts((prev) => {
      const current = prev[job.id] ?? { answers: { ...prefillAll(job, profile) }, phase: { type: "step", index: 0 } };
      return { ...prev, [job.id]: { ...current, phase: next } };
    });
  }

  function clearJobEntry() {
    setNumericRaw({});
    setNumericIssue({});
    setFileIssue({});
    setAttempted(false);
    setReviewEditIndex(null);
  }

  function switchJob(id: string) {
    setJobId(id);
    clearJobEntry();
  }

  function changeLang(next: Locale) {
    setLang(next);
    setNumericRaw((prev) => {
      const formatted = { ...prev };
      for (const question of job.questions) {
        if (question.type !== "numeric") continue;
        const value = answers[question.id];
        if (typeof value === "number" && formatted[question.id] != null && !numericIssue[question.id]) {
          formatted[question.id] = formatInteger(value, next);
        }
      }
      return formatted;
    });
  }

  function onNumber(question: Question, raw: string) {
    setNumericRaw((prev) => ({ ...prev, [question.id]: raw }));
    const parsed = parseIntegerInput(raw, lang);
    if (parsed.ok) {
      setNumericIssue((prev) => dropKey(prev, question.id));
      setAnswer(question.id, parsed.value);
      return;
    }
    setAnswer(question.id, undefined);
    if (parsed.reason === "empty") {
      setNumericIssue((prev) => dropKey(prev, question.id));
      return;
    }
    setNumericIssue((prev) => ({ ...prev, [question.id]: parsed.reason === "decimal" ? "decimal" : "invalid" }));
  }

  function visibleError(question: Question): string | undefined {
    const err = validateAnswer(
      question,
      answers[question.id],
      { numericIssue: numericIssue[question.id] ?? null, fileIssue: fileIssue[question.id] ?? null },
      today,
    );
    if (!err) return undefined;
    if (err.code === "required" && !attempted) return undefined;
    return messageFor(lang, err, question);
  }

  function collectErrors(group: Question[]): Record<string, FieldError> {
    const found: Record<string, FieldError> = {};
    for (const question of group) {
      const err = validateAnswer(
        question,
        answers[question.id],
        { numericIssue: numericIssue[question.id] ?? null, fileIssue: fileIssue[question.id] ?? null },
        today,
      );
      if (err) found[question.id] = err;
    }
    return found;
  }

  function goNext() {
    if (phase.type !== "step") return;
    const group = groups[phase.index] ?? [];
    const found = collectErrors(group);
    if (Object.keys(found).length > 0) {
      setAttempted(true);
      focusFirst(found);
      return;
    }
    if (reviewEditIndex === phase.index) {
      setReviewEditIndex(null);
      setPhase({ type: "review" });
      return;
    }
    if (phase.index + 1 < groups.length) setPhase({ type: "step", index: phase.index + 1 });
    else setPhase({ type: "review" });
  }

  function back() {
    setReviewEditIndex(null);
    if (phase.type === "review") {
      setPhase({ type: "step", index: Math.max(0, groups.length - 1) });
      return;
    }
    if (phase.type === "step" && phase.index > 0) setPhase({ type: "step", index: phase.index - 1 });
  }

  function edit(id: string) {
    const index = groups.findIndex((group) => group.some((question) => question.id === id));
    if (index < 0) return;
    setReviewEditIndex(index);
    setPhase({ type: "step", index });
  }

  function send() {
    if (payload == null || !payload.screening.passed) return;
    setPhase({ type: "sent" });
  }

  function addFileLater(question: Question) {
    if (question.required) {
      setPhase({ type: "left" });
      return;
    }
    setAnswer(question.id, undefined);
    setFileIssue((prev) => dropKey(prev, question.id));
    if (phase.type !== "step") return;
    if (reviewEditIndex === phase.index) {
      setReviewEditIndex(null);
      setPhase({ type: "review" });
      return;
    }
    if (phase.index + 1 < groups.length) setPhase({ type: "step", index: phase.index + 1 });
    else setPhase({ type: "review" });
  }

  const progress =
    phase.type === "sent" || phase.type === "left"
      ? null
      : stepProgress(phase.type === "review" ? "review" : "step", phase.type === "step" ? phase.index : 0, groups.length);
  const showPayload = process.env.NEXT_PUBLIC_SHOW_PAYLOAD === "true";
  const onFirstStep = phase.type === "step" && phase.index === 0;
  const continueLabel =
    phase.type === "step" && reviewEditIndex === phase.index ? t.backToReview : t.continue;

  return (
    <div className="shell">
      <a className="skip" href="#questions">
        {t.skip}
      </a>
      <header className="topbar">
        <div className="topbar-tools">
          <div className="job-field">
            <label className="sr-only" htmlFor="job">
              {t.jobLabel}
            </label>
            <select id="job" className="job-select" value={job.id} onChange={(event) => switchJob(event.target.value)}>
              {jobs.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.company}
                </option>
              ))}
            </select>
            <span className="icon job-chevron" aria-hidden="true">
              expand_more
            </span>
          </div>
          <div className="lang" role="group" aria-label={lang === "de" ? "Sprache" : "Language"}>
            <button type="button" aria-pressed={lang === "de"} aria-label={t.langDeName} onClick={() => changeLang("de")}>
              {t.langDe}
            </button>
            <button type="button" aria-pressed={lang === "en"} aria-label={t.langEnName} onClick={() => changeLang("en")}>
              {t.langEn}
            </button>
          </div>
        </div>
        {progress ? (
          <div className="topbar-progress">
            <p className="step-label">{t.step(progress.current, progress.total)}</p>
            <div className="segments" aria-hidden="true">
              {Array.from({ length: progress.total }, (_, index) => (
                <span key={index} className={index < progress.done ? "segment is-done" : "segment"} />
              ))}
            </div>
          </div>
        ) : null}
      </header>

      {phase.type === "sent" || phase.type === "left" ? (
        <div className="main">
          <Result
            job={job}
            t={t}
            payload={showPayload ? payload : null}
            kind={phase.type}
            onBack={() => setPhase({ type: "review" })}
          />
        </div>
      ) : (
        <form
          className="flow"
          id="questions"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (phase.type === "step") goNext();
            else if (phase.type === "review" && payload.screening.passed) send();
          }}
        >
          <div className="main">
            <div className="card">
              {profile.first_name ? <p className="hello">{t.hi(profile.first_name)}</p> : null}
              <h1>{job.title}</h1>
              <p className="company">{job.company}</p>
              <p className="progress-label">{t.aboutMinutes(minutes)}</p>

              {groups.length === 0 ? <p className="lead">{t.emptyJob}</p> : null}

              {phase.type === "step" && groups[phase.index] ? (
                <div className="questions">
                  {groups[phase.index].map((question) => (
                    <QuestionBlock
                      key={question.id}
                      question={question}
                      jobLanguage={job.language}
                      lang={lang}
                      t={t}
                      answers={answers}
                      profile={profile}
                      today={today}
                      numericRaw={numericRaw}
                      error={visibleError(question)}
                      onChange={setAnswer}
                      onNumber={onNumber}
                      onNumberFocus={(id) => {
                        const value = answers[id];
                        if (typeof value === "number" && !numericIssue[id]) {
                          setNumericRaw((prev) => ({ ...prev, [id]: formatInteger(value, lang) }));
                        }
                      }}
                      onNumberBlur={(id) => {
                        const value = answers[id];
                        if (typeof value === "number" && !numericIssue[id]) {
                          setNumericRaw((prev) => ({ ...prev, [id]: formatInteger(value, lang) }));
                        }
                      }}
                      onFileIssue={(id, issue) => {
                        setFileIssue((prev) => {
                          const next = { ...prev };
                          if (issue) next[id] = issue;
                          else delete next[id];
                          return next;
                        });
                      }}
                      onFileLater={addFileLater}
                    />
                  ))}
                </div>
              ) : null}

              {phase.type === "review" ? (
                <Review
                  job={job}
                  answers={answers}
                  locale={lang}
                  t={t}
                  failed={payload.screening.failed}
                  payload={showPayload ? payload : null}
                  onEdit={edit}
                />
              ) : null}
            </div>
          </div>
          <div className="actions">
            <div className="action-row">
              {onFirstStep ? null : (
                <button type="button" className="btn btn-ghost" onClick={back}>
                  {t.back}
                </button>
              )}
              {phase.type === "step" ? (
                <button type="submit" className="btn btn-primary">
                  {continueLabel}
                </button>
              ) : null}
              {phase.type === "review" && payload.screening.passed ? (
                <button type="submit" className="btn btn-primary">
                  {t.send}
                </button>
              ) : null}
            </div>
            <button type="button" className="btn btn-quiet" onClick={() => setPhase({ type: "left" })}>
              {t.leave}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function dropKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record };
  delete next[key];
  return next;
}

function focusFirst(found: Record<string, FieldError>) {
  const id = Object.keys(found)[0];
  if (!id) return;
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const target = el.matches("input, textarea, select, button")
      ? el
      : el.querySelector<HTMLElement>("input, textarea, button");
    (target ?? el).focus();
  });
}

function hintFor(question: Question, t: Messages): string | undefined {
  const hints: string[] = [];
  if (question.profileField === "salary_expectation") hints.push(t.salaryHint);
  if (question.type === "file") hints.push(t.fileHint);
  if (question.type === "select" && (question.maxChoices ?? 1) > 1) hints.push(t.upTo(question.maxChoices ?? 1));
  if (question.type === "date" && question.minDate === "today") hints.push(t.dateFromToday);
  return hints.length > 0 ? hints.join(" ") : undefined;
}

function QuestionBlock({
  question,
  jobLanguage,
  lang,
  t,
  answers,
  profile,
  today,
  numericRaw,
  error,
  onChange,
  onNumber,
  onNumberFocus,
  onNumberBlur,
  onFileIssue,
  onFileLater,
}: {
  question: Question;
  jobLanguage: Locale;
  lang: Locale;
  t: Messages;
  answers: Answers;
  profile: Profile;
  today: string;
  numericRaw: Record<string, string>;
  error?: string;
  onChange: (id: string, value: AnswerValue | undefined) => void;
  onNumber: (question: Question, raw: string) => void;
  onNumberFocus: (id: string) => void;
  onNumberBlur: (id: string) => void;
  onFileIssue: (id: string, issue: "file_type" | "file_size" | null) => void;
  onFileLater: (question: Question) => void;
}) {
  const detected = detectQuestionLanguage(question.question, jobLanguage);
  const languageNote = detected === lang ? undefined : detected === "de" ? t.questionInGerman : t.questionInEnglish;
  const filled = prefillAnswer(question, profile);
  const showProfile = filled !== undefined && answers[question.id] === filled;
  const freshness = formatProfileMonth(profile.updated_at, lang);
  const profileNote = showProfile ? (freshness ? t.fromProfileWhen(freshness) : t.fromProfile) : undefined;
  const hint = hintFor(question, t);
  const value = answers[question.id];
  const shared = {
    question,
    value,
    error,
    hint,
    profileNote,
    languageNote,
    t,
    onChange: (next: AnswerValue | undefined) => onChange(question.id, next),
  };

  if (question.type === "text") return <TextQuestion {...shared} />;
  if (question.type === "numeric") {
    const raw = Object.prototype.hasOwnProperty.call(numericRaw, question.id)
      ? numericRaw[question.id]
      : typeof value === "number"
        ? formatInteger(value, lang)
        : "";
    const mayNotFit = salaryMayNotFit(question, value);
    return (
      <NumericQuestion
        {...shared}
        raw={raw}
        currency={
          question.id === "salary_expectation" || question.profileField === "salary_expectation"
            ? lang === "de"
              ? "after"
              : "before"
            : undefined
        }
        hint={mayNotFit ? t.salaryMayNotFit : hint}
        onChange={(rawValue) => onNumber(question, rawValue)}
        onFocus={() => onNumberFocus(question.id)}
        onBlur={() => onNumberBlur(question.id)}
      />
    );
  }
  if (question.type === "date") return <DateQuestion {...shared} today={today} />;
  if (question.type === "boolean") return <BooleanQuestion {...shared} />;
  if (question.type === "select") return <SelectQuestion {...shared} />;
  return (
    <FileQuestion
      {...shared}
      locale={lang}
      onFileIssue={(issue) => onFileIssue(question.id, issue)}
      onLater={() => onFileLater(question)}
    />
  );
}
