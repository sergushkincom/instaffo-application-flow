import { isAnswered } from "./payload";
import type { Answers, Phase, Question } from "./types";

// A required file has no "later" control. Leave application is the exit.
// An optional file with no file uses the main Skip button.
export function fileStepAction(question: Question, answered: boolean): "continue" | "skip" | "block" {
  if (question.type !== "file") return answered || !question.required ? "continue" : "block";
  if (question.required) return answered ? "continue" : "block";
  return answered ? "continue" : "skip";
}

export function stepIsSkippable(questions: Question[], answers: Answers): boolean {
  if (questions.length === 0) return false;
  if (questions.some((question) => question.required)) return false;
  return questions.every((question) => !isAnswered(question, answers[question.id]));
}

export function primaryLabel(questions: Question[], answers: Answers): "continue" | "skip" {
  return stepIsSkippable(questions, answers) ? "skip" : "continue";
}

// The button stays enabled. A failed check tells the tap where to go.
export function primaryResult(input: {
  phase: "step" | "review";
  errorIds: string[];
  screeningPassed: boolean;
}): "advance" | "focus-error" | "focus-notice" {
  if (input.phase === "review") return input.screeningPassed ? "advance" : "focus-notice";
  if (input.errorIds.length > 0) return "focus-error";
  return "advance";
}

// The greeting and job title belong to the first entry step only.
// Editing that same step from review keeps the question, not the intro.
export function showEntryHeader(phase: Phase, editingReview: boolean): boolean {
  return phase.type === "step" && phase.index === 0 && !editingReview;
}

// 1 means the next group comes in from the right. -1 means it comes in from the left.
// Review sits after the last question group. Sent and left are not steps, so they do not slide.
export function stepDirection(from: Phase, to: Phase, groupCount: number): 1 | -1 | 0 {
  const rank = (phase: Phase): number | null => {
    if (phase.type === "step") return phase.index;
    if (phase.type === "review") return groupCount;
    return null;
  };
  const start = rank(from);
  const end = rank(to);
  if (start == null || end == null || start === end) return 0;
  return end > start ? 1 : -1;
}

export function secondaryAction(input: {
  phase: "step" | "review";
  stepIndex: number;
  editingReview: boolean;
}): "back" | "back-to-review" | null {
  if (input.editingReview && input.phase === "step") return "back-to-review";
  if (input.phase === "review" || input.stepIndex > 0) return "back";
  return null;
}

// Required stays quiet until Continue, or until a field the Talent typed in is left.
// A wrong format can show while typing, and it clears as soon as the value is valid.
export function shouldShowFieldError(input: {
  code: "required" | "other";
  attempted: boolean;
  touched: boolean;
  dirty: boolean;
}): boolean {
  if (input.code === "required") return input.attempted || input.touched;
  return input.attempted || input.touched || input.dirty;
}

// A blocked review must not offer a send button that does nothing.
export function reviewPrimary(screeningPassed: boolean): "send" | "change-salary" {
  return screeningPassed ? "send" : "change-salary";
}

export function resumePhase(leftFrom: { type: "step"; index: number } | { type: "review" } | undefined): Phase {
  if (leftFrom?.type === "step") return { type: "step", index: leftFrom.index };
  if (leftFrom?.type === "review") return { type: "review" };
  return { type: "step", index: 0 };
}

// Failed answers stay in the notice. The list under it does not repeat them.
export function reviewListIds(questions: Question[], failed: string[]): string[] {
  const blocked = new Set(failed);
  return questions.filter((question) => !blocked.has(question.id)).map((question) => question.id);
}

// How far to scroll so the field and its message sit inside the view, above the footer.
export function scrollDelta(input: {
  fieldTop: number;
  errorBottom: number;
  viewTop: number;
  viewBottom: number;
  padding: number;
}): number {
  const top = input.viewTop + input.padding;
  const bottom = input.viewBottom - input.padding;
  if (input.fieldTop < top) return input.fieldTop - top;
  if (input.errorBottom > bottom) return input.errorBottom - bottom;
  return 0;
}
