import { groupQuestions } from "./steps";
import { isAnswered } from "./payload";
import type { AnswerValue, Draft, Job, Phase } from "./types";
import { isRecord } from "./types";

export function sanitizeDraft(input: unknown, job: Job): Draft | null {
  if (!isRecord(input) || !isRecord(input.answers)) return null;
  const answers: Draft["answers"] = {};
  for (const question of job.questions) {
    const value = input.answers[question.id] as AnswerValue | undefined;
    if (isAnswered(question, value)) answers[question.id] = value as AnswerValue;
  }
  const stepCount = groupQuestions(job.questions).length;
  const phase = sanitizePhase(input.phase, stepCount);
  const leftFrom = sanitizeLeftFrom(input.leftFrom, stepCount);
  return leftFrom ? { answers, phase, leftFrom } : { answers, phase };
}

function sanitizeLeftFrom(value: unknown, stepCount: number): Draft["leftFrom"] {
  const phase = sanitizePhase(value, stepCount);
  if (phase.type === "step" || phase.type === "review") return phase;
  return undefined;
}

function sanitizePhase(phase: unknown, stepCount: number): Phase {
  if (!isRecord(phase)) return { type: "step", index: 0 };
  if (phase.type === "review" || phase.type === "sent" || phase.type === "left") {
    return { type: phase.type };
  }
  if (phase.type === "step" && typeof phase.index === "number" && Number.isInteger(phase.index)) {
    if (phase.index >= 0 && phase.index < Math.max(stepCount, 1)) {
      return { type: "step", index: phase.index };
    }
  }
  return { type: "step", index: 0 };
}
