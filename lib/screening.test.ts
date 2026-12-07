import { describe, expect, it } from "vitest";
import longJson from "../jobs/long.json";
import { parseJob } from "./schema";
import { failedRuleIds, salaryMayNotFit } from "./screening";

const long = parseJob(longJson);

const passing = {
  notice_period: "3_months",
  german_level: "B1",
  salary_expectation: 85000,
  eu_work_permit: true,
  starting_date: "2026-12-20",
  years_of_experience: 5,
};

describe("failedRuleIds", () => {
  it("uses a strict less-than for must_be_below", () => {
    expect(failedRuleIds(long, { ...passing, salary_expectation: 89999 })).not.toContain("salary_expectation");
    expect(failedRuleIds(long, { ...passing, salary_expectation: 90000 })).toContain("salary_expectation");
    expect(failedRuleIds(long, { ...passing, salary_expectation: 95000 })).toContain("salary_expectation");
  });

  it("fails a rule when the answer is missing", () => {
    expect(failedRuleIds(long, {})).toEqual(["salary_expectation", "eu_work_permit", "years_of_experience"]);
  });

  it("passes must_be_at_least on the threshold and fails below it", () => {
    expect(failedRuleIds(long, { ...passing, years_of_experience: 5 })).not.toContain("years_of_experience");
    expect(failedRuleIds(long, { ...passing, years_of_experience: 4 })).toContain("years_of_experience");
  });

  it("does not fail a rule that was ignored on the wrong type", () => {
    const job = parseJob({
      id: "j",
      title: "T",
      company: "C",
      language: "de",
      questions: [{ type: "text", id: "country", question: "Land", required: true, must_be_true: true }],
    });
    expect(failedRuleIds(job, {})).toEqual([]);
    expect(failedRuleIds(job, { country: "DE" })).toEqual([]);
  });

  it("fails an optional question when its rule has no answer", () => {
    const job = parseJob({
      id: "j",
      title: "T",
      company: "C",
      language: "en",
      questions: [{ type: "numeric", id: "years", question: "Years", required: false, must_be_at_least: 3 }],
    });
    expect(failedRuleIds(job, {})).toEqual(["years"]);
    expect(failedRuleIds(job, { years: 3 })).toEqual([]);
  });

  it("flags a salary that fails its rule without needing the threshold in the UI", () => {
    const salary = long.questions.find((question) => question.id === "salary_expectation");
    expect(salary && salaryMayNotFit(salary, 95000)).toBe(true);
    expect(salary && salaryMayNotFit(salary, 89999)).toBe(false);
    expect(salary && salaryMayNotFit(salary, undefined)).toBe(false);
  });
});
