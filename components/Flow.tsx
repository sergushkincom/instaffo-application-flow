"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { copy, messageFor } from "../i18n";
import type { Messages } from "../i18n/en";
import { buildPayload } from "../lib/payload";
import { prefillAll, prefillAnswer } from "../lib/prefill";
import { sanitizeDraft } from "../lib/draft";
import { formatInteger, formatProfileMonth, parseDateInput, parseIntegerInput, todayISO } from "../lib/format";
import { salaryMayNotFit } from "../lib/screening";
import { detectQuestionLanguage, stripEmoji } from "../lib/text";
import { estimateMinutes, groupQuestions, stepProgress } from "../lib/steps";
import { primaryLabel, primaryResult, resumePhase, reviewPrimary, scrollDelta, shouldShowFieldError, showEntryHeader, stepDirection } from "../lib/ui-rules";
import { validateAnswer } from "../lib/validate";
import type { Answers, AnswerValue, Draft, FieldError, Job, Locale, Phase, Profile, Question } from "../lib/types";
import { isRecord } from "../lib/types";
import { Icon } from "./Icon";
import { StepMotion, useReducedMotion } from "./motion";
import { SendButton, type SendState } from "./SendButton";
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
  const [dateRaw, setDateRaw] = useState<Record<string, string>>({});
  const [dateIssue, setDateIssue] = useState<Record<string, "invalid">>({});
  const [fileIssue, setFileIssue] = useState<Record<string, "file_type" | "file_size">>({});
  const [attempted, setAttempted] = useState(false);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [focusRequest, setFocusRequest] = useState<{ id: string; tick: number } | null>(null);
  const [reviewEditIndex, setReviewEditIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<1 | -1 | 0>(0);
  const [motionReady, setMotionReady] = useState(false);
  const [sendState, setSendState] = useState<SendState>("idle");
  const focusField = useRef(false);
  const reduceMotion = useReducedMotion();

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
    const id = requestAnimationFrame(() => setMotionReady(true));
    return () => cancelAnimationFrame(id);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
    if (job) document.title = `${job.title} · ${t.send}`;
  }, [lang, ready, job, t.send]);

  const phaseKey = phase.type === "step" ? `step-${phase.index}` : phase.type;
  useEffect(() => {
    const area = scrollArea();
    if (area) area.scrollTop = 0;
    window.scrollTo(0, 0);
    if (focusField.current) {
      focusField.current = false;
      return;
    }
    const current = document.querySelector("[data-step-current]");
    const heading =
      current?.querySelector<HTMLElement>("[data-step-heading], #step-heading") ??
      document.querySelector<HTMLElement>(".result #step-heading");
    heading?.focus({ preventScroll: true });
  }, [jobId, phaseKey]);

  useEffect(() => {
    const root = document.documentElement;
    const markPointer = () => root.classList.add("pointer");
    const markKeys = (event: KeyboardEvent) => {
      if (event.key === "Tab" || event.key.startsWith("Arrow")) root.classList.remove("pointer");
    };
    window.addEventListener("pointerdown", markPointer, true);
    window.addEventListener("keydown", markKeys, true);
    return () => {
      window.removeEventListener("pointerdown", markPointer, true);
      window.removeEventListener("keydown", markKeys, true);
    };
  }, []);

  useEffect(() => {
    if (!focusRequest) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => reveal(focusRequest.id));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [focusRequest]);

  useEffect(() => {
    if (sendState === "sending") {
      const timer = window.setTimeout(() => setSendState("done"), 800);
      return () => window.clearTimeout(timer);
    }
    if (sendState === "done") {
      const timer = window.setTimeout(() => {
        setSendState("idle");
        setPhase({ type: "sent" });
      }, 700);
      return () => window.clearTimeout(timer);
    }
  }, [sendState, job?.id]);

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

  function goTo(next: Phase) {
    setDirection(stepDirection(phase, next, groups.length));
    setPhase(next);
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
    setDateRaw({});
    setDateIssue({});
    setFileIssue({});
    setAttempted(false);
    setDirty({});
    setTouched({});
    setReviewEditIndex(null);
  }

  function markDirty(id: string) {
    setDirty((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }

  function markTouched(id: string) {
    setTouched((prev) => {
      if (!dirty[id] || prev[id]) return prev;
      return { ...prev, [id]: true };
    });
  }

  function switchJob(id: string) {
    setDirection(0);
    setSendState("idle");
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
      {
        numericIssue: numericIssue[question.id] ?? null,
        fileIssue: fileIssue[question.id] ?? null,
        dateIssue: dateIssue[question.id] ?? null,
      },
      today,
    );
    if (!err) return undefined;
    const show = shouldShowFieldError({
      code: err.code === "required" ? "required" : "other",
      attempted,
      touched: Boolean(touched[question.id]),
      dirty: Boolean(dirty[question.id]),
    });
    if (!show) return undefined;
    return messageFor(lang, err, question);
  }

  function pendingDateIssues(group: Question[]): Record<string, "invalid"> {
    const pending: Record<string, "invalid"> = {};
    for (const question of group) {
      if (question.type !== "date") continue;
      const raw = dateRaw[question.id];
      if (raw == null || raw.trim() === "") continue;
      const parsed = parseDateInput(raw, lang);
      if (!parsed.ok && parsed.reason !== "empty") pending[question.id] = "invalid";
    }
    return pending;
  }

  function collectErrors(group: Question[], extraDates: Record<string, "invalid"> = {}): Record<string, FieldError> {
    const found: Record<string, FieldError> = {};
    for (const question of group) {
      const err = validateAnswer(
        question,
        answers[question.id],
        {
          numericIssue: numericIssue[question.id] ?? null,
          fileIssue: fileIssue[question.id] ?? null,
          dateIssue: extraDates[question.id] ?? dateIssue[question.id] ?? null,
        },
        today,
      );
      if (err) found[question.id] = err;
    }
    return found;
  }

  function goNext() {
    if (phase.type !== "step") return;
    const group = groups[phase.index] ?? [];
    const pending = pendingDateIssues(group);
    if (Object.keys(pending).length > 0) setDateIssue((prev) => ({ ...prev, ...pending }));
    const found = collectErrors(group, pending);
    if (primaryResult({ phase: "step", errorIds: Object.keys(found), screeningPassed: true }) === "focus-error") {
      setAttempted(true);
      setFocusRequest({ id: Object.keys(found)[0], tick: Date.now() });
      return;
    }
    if (reviewEditIndex === phase.index) {
      setReviewEditIndex(null);
      goTo({ type: "review" });
      return;
    }
    if (phase.index + 1 < groups.length) goTo({ type: "step", index: phase.index + 1 });
    else goTo({ type: "review" });
  }

  function askToSend() {
    if (primaryResult({ phase: "review", errorIds: [], screeningPassed: payload?.screening.passed === true }) === "focus-notice") {
      setFocusRequest({ id: "screening-notice", tick: Date.now() });
      return;
    }
    startSend();
  }

  function leave() {
    setAttempted(false);
    setReviewEditIndex(null);
    setDrafts((prev) => {
      const current = prev[job.id] ?? { answers: { ...prefillAll(job, profile) }, phase };
      const leftFrom = phase.type === "step" || phase.type === "review" ? phase : current.leftFrom;
      return { ...prev, [job.id]: { ...current, phase: { type: "left" }, leftFrom } };
    });
  }

  function returnFromLeft() {
    setDrafts((prev) => {
      const current = prev[job.id] ?? { answers: { ...prefillAll(job, profile) }, phase: { type: "step" as const, index: 0 } };
      return { ...prev, [job.id]: { ...current, phase: resumePhase(current.leftFrom) } };
    });
  }

  function back() {
    setReviewEditIndex(null);
    if (phase.type === "review") {
      goTo({ type: "step", index: Math.max(0, groups.length - 1) });
      return;
    }
    if (phase.type === "step" && phase.index > 0) goTo({ type: "step", index: phase.index - 1 });
  }

  function edit(id: string) {
    const index = groups.findIndex((group) => group.some((question) => question.id === id));
    if (index < 0) return;
    focusField.current = true;
    setReviewEditIndex(index);
    goTo({ type: "step", index });
    setFocusRequest({ id, tick: Date.now() });
  }

  function send() {
    if (payload == null || !payload.screening.passed) return;
    setSendState("idle");
    setPhase({ type: "sent" });
  }

  function startSend() {
    if (payload == null || !payload.screening.passed) return;
    if (sendState !== "idle") return;
    if (reduceMotion) {
      send();
      return;
    }
    setSendState("sending");
  }

  const progress =
    phase.type === "sent" || phase.type === "left"
      ? null
      : stepProgress(phase.type === "review" ? "review" : "step", phase.type === "step" ? phase.index : 0, groups.length);
  const showPayload = process.env.NEXT_PUBLIC_SHOW_PAYLOAD === "true";
  const onFirstStep = phase.type === "step" && phase.index === 0;
  const editingReview = phase.type === "step" && reviewEditIndex === phase.index;
  const stepLabel =
    phase.type === "step" && primaryLabel(groups[phase.index] ?? [], answers) === "skip" ? t.skipStep : t.continue;

  return (
    <div className={motionReady ? "shell motion-ready" : "shell"}>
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
            <Icon name="expand_more" className="job-chevron" />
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
                <span key={index} className={index < progress.done ? "segment is-done" : "segment"}>
                  <span className="segment-fill" />
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </header>

      {phase.type === "sent" || phase.type === "left" ? (
        <div className="main" data-step-current="">
          <Result
            job={job}
            t={t}
            payload={showPayload ? payload : null}
            kind={phase.type}
            onBack={returnFromLeft}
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
            else if (phase.type === "review") {
              if (sendState !== "idle") return;
              askToSend();
            }
          }}
        >
          <div className="main">
            <div className="card">
              <StepMotion stepKey={`${job.id}:${phaseKey}`} direction={direction}>
              {showEntryHeader(phase, editingReview) ? (
                <>
                  {profile.first_name ? <p className="hello">{t.hi(profile.first_name)}</p> : null}
                  <h1>{job.title}</h1>
                  <p className="company">{job.company}</p>
                  <p className="progress-label">{t.aboutMinutes(minutes)}</p>
                </>
              ) : null}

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
                      heading={groups[phase.index]?.[0]?.id === question.id}
                      onChange={(id, value) => {
                        markDirty(id);
                        setAnswer(id, value);
                      }}
                      onNumber={(item, raw) => {
                        markDirty(item.id);
                        onNumber(item, raw);
                      }}
                      onLeave={() => markTouched(question.id)}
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
                        if (issue) markDirty(id);
                        setFileIssue((prev) => {
                          const next = { ...prev };
                          if (issue) next[id] = issue;
                          else delete next[id];
                          return next;
                        });
                      }}
                      onDateDraft={(id, raw) => {
                        markDirty(id);
                        setDateRaw((prev) => ({ ...prev, [id]: raw }));
                      }}
                      onDateIssue={(id, issue) => {
                        setDateIssue((prev) => {
                          if (issue) return { ...prev, [id]: issue };
                          return dropKey(prev, id);
                        });
                      }}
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
              </StepMotion>
            </div>
          </div>
          <div className="actions">
            <div className="action-row">
              {editingReview ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setReviewEditIndex(null);
                    goTo({ type: "review" });
                  }}
                >
                  <Icon name="arrow_back" />
                  {t.backToReview}
                </button>
              ) : onFirstStep ? null : (
                <button type="button" className="btn btn-ghost" onClick={back} disabled={sendState !== "idle"}>
                  <Icon name="arrow_back" />
                  {t.back}
                </button>
              )}
              {phase.type === "step" ? (
                <button type="submit" className="btn btn-primary">
                  {stepLabel}
                  <Icon name="arrow_forward" className="icon-on-primary" />
                </button>
              ) : reviewPrimary(payload.screening.passed) === "change-salary" ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  data-action="change-salary"
                  onClick={(event) => {
                    event.preventDefault();
                    const salary = job.questions.find(
                      (question) => question.id === "salary_expectation" || question.profileField === "salary_expectation",
                    );
                    edit(salary?.id ?? "salary_expectation");
                  }}
                >
                  {t.changeSalary}
                </button>
              ) : (
                <SendButton state={sendState} idleLabel={t.send} sendingLabel={t.sending} doneLabel={t.sentCheck} />
              )}
            </div>
            <button type="button" className="btn btn-quiet" onClick={leave} disabled={sendState !== "idle"}>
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

function scrollArea(): HTMLElement | null {
  const candidates = [document.querySelector(".device-scroll .main"), document.querySelector(".shell .main")];
  for (const node of candidates) {
    if (node instanceof HTMLElement && /(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node;
  }
  return document.scrollingElement instanceof HTMLElement ? document.scrollingElement : null;
}

function reveal(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const field = el.closest(".field") ?? el;
  const message = document.getElementById(`${id}-error`);
  const scrolling = scrollArea();
  const footer = document.querySelector(".actions");
  const innerScroll = Boolean(scrolling && scrolling !== document.scrollingElement);
  const viewTop = innerScroll && scrolling ? scrolling.getBoundingClientRect().top : 0;
  const viewBottom =
    (innerScroll && scrolling ? scrolling.getBoundingClientRect().bottom : window.innerHeight) -
    (innerScroll ? 0 : (footer?.getBoundingClientRect().height ?? 0));
  const delta = scrollDelta({
    fieldTop: field.getBoundingClientRect().top,
    errorBottom: (message ?? field).getBoundingClientRect().bottom,
    viewTop,
    viewBottom,
    padding: 8,
  });
  if (scrolling) scrolling.scrollTop += delta;
  else window.scrollBy(0, delta);
  const target = el.matches("input, textarea, select, button")
    ? el
    : (el.querySelector("input, textarea, select, button") ?? el);
  if (target instanceof HTMLElement) target.focus();
}

function hintFor(question: Question, t: Messages): string | undefined {
  const hints: string[] = [];
  if (question.profileField === "salary_expectation") hints.push(t.salaryHint);
  if (question.type === "select" && (question.maxChoices ?? 1) > 1) hints.push(t.pickUpTo(question.maxChoices ?? 1));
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
  onDateDraft,
  onDateIssue,
  onLeave,
  heading,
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
  onDateDraft: (id: string, raw: string) => void;
  onDateIssue: (id: string, issue: "invalid" | null) => void;
  onLeave: () => void;
  heading?: boolean;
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
    heading,
    onChange: (next: AnswerValue | undefined) => onChange(question.id, next),
  };

  let body = <TextQuestion {...shared} />;
  if (question.type === "numeric") {
    const raw = Object.prototype.hasOwnProperty.call(numericRaw, question.id)
      ? numericRaw[question.id]
      : typeof value === "number"
        ? formatInteger(value, lang)
        : "";
    const mayNotFit = salaryMayNotFit(question, value);
    body = (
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
  } else if (question.type === "date") {
    body = (
      <DateQuestion
        {...shared}
        locale={lang}
        today={today}
        onIssue={(issue) => onDateIssue(question.id, issue)}
        onDraft={(raw) => onDateDraft(question.id, raw)}
      />
    );
  } else if (question.type === "boolean") body = <BooleanQuestion {...shared} />;
  else if (question.type === "select") body = <SelectQuestion {...shared} />;
  else if (question.type === "file") {
    body = <FileQuestion {...shared} onFileIssue={(issue) => onFileIssue(question.id, issue)} />;
  }
  return (
    <div
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onLeave();
      }}
    >
      {body}
    </div>
  );
}
