import type { Question } from "./types";

// D1. Up to 3 short questions share a step. A file or a multiline question gets its own step.
// Review is always the last step. bad.json is 6 question steps plus review, 7 in all.
// The recruiter's order stays as written.
export const SHORT_GROUP_SIZE = 3;

const MEDIAN_SECONDS: Record<string, number> = {
  select: 6,
  boolean: 4,
  date: 9,
  numeric: 11,
  text: 28,
  file: 48,
};

export function isHeavy(question: Question): boolean {
  return question.type === "file" || (question.type === "text" && question.multiline === true);
}

export function groupQuestions(questions: Question[]): Question[][] {
  const groups: Question[][] = [];
  let bucket: Question[] = [];
  const flush = () => {
    if (bucket.length === 0) return;
    groups.push(bucket);
    bucket = [];
  };
  for (const question of questions) {
    if (isHeavy(question)) {
      flush();
      groups.push([question]);
      continue;
    }
    bucket.push(question);
    if (bucket.length === SHORT_GROUP_SIZE) flush();
  }
  flush();
  return groups;
}

// "Step 6 of 7" is 7 segments with 6 done. The count includes the review step.
export function stepProgress(
  phase: "step" | "review",
  stepIndex: number,
  groupCount: number,
): { current: number; total: number; done: number } {
  const total = Math.max(groupCount + 1, 1);
  const current = phase === "review" || groupCount === 0 ? total : Math.min(Math.max(stepIndex, 0) + 1, total);
  return { current, total, done: current };
}

// One rule for every job. Add the median seconds for each question's type from
// data/drop_off_by_step.csv, then round to the nearest minute, and never show
// less than 1. select 6, boolean 4, date 9, numeric 11, single-line text 28,
// multiline text 95, file 48. short.json is about 2 minutes because its
// multiline question alone is 95 seconds. long.json is about 1 minute.
// bad.json is about 4 minutes.
export function estimateMinutes(questions: Question[]): number {
  let seconds = 0;
  for (const question of questions) {
    if (question.type === "text" && question.multiline) seconds += 95;
    else seconds += MEDIAN_SECONDS[question.type] ?? 15;
  }
  return Math.max(1, Math.round(seconds / 60));
}
