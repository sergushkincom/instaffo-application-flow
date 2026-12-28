"use client";

import { useEffect, useState } from "react";
import type { Messages } from "../i18n/en";
import type { Job, Payload } from "../lib/types";
import { useReducedMotion } from "./motion";

type Props = {
  job: Job;
  t: Messages;
  payload: Payload | null;
  kind: "sent" | "left";
  onBack: () => void;
};

export function Result({ job, t, payload, kind, onBack }: Props) {
  const sent = kind === "sent";
  const reduce = useReducedMotion();
  const steps = sent ? t.nextSteps(job.company) : [];
  const [shown, setShown] = useState(reduce || !sent ? steps.length : 0);

  useEffect(() => {
    if (!sent) return;
    if (reduce) {
      setShown(steps.length);
      return;
    }
    setShown(0);
    const timers = steps.map((_, index) => window.setTimeout(() => setShown(index + 1), 200 * (index + 1)));
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [sent, reduce, job.company, steps.length]);

  return (
    <div className="card result">
      <h1 id="step-heading" tabIndex={-1}>
        {sent ? t.sentTitle : t.leftTitle}
      </h1>
      <p className="company">{job.company}</p>
      <p className={sent ? "confirm" : "lead"}>{sent ? t.sentBody(job.company) : t.leftBody}</p>
      {sent ? (
        <div className="next-steps">
          <h2>{t.nextTitle}</h2>
          <ol>
            {steps.map((step, index) => (
              <li key={step} className={index < shown ? "next-step is-in" : "next-step"}>
                <span className="next-step-index" aria-hidden="true">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      {payload ? <pre className="payload">{JSON.stringify(payload, null, 2)}</pre> : null}
      <button type="button" className="btn btn-ghost" onClick={onBack}>
        {t.backToAnswers}
      </button>
    </div>
  );
}
