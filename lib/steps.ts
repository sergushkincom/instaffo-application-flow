import type { Question } from "./types";

// D1. Up to 3 short questions share a step. Multiline and file each get their own step.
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

// Medians from data/drop_off_by_step.csv, rounded to a minute for the "about N minutes" line.
export function estimateMinutes(questions: Question[]): number {
  let seconds = 0;
  for (const question of questions) {
    if (question.type === "text" && question.multiline) seconds += 95;
    else seconds += MEDIAN_SECONDS[question.type] ?? 15;
  }
  return Math.max(1, Math.round(seconds / 60));
}
