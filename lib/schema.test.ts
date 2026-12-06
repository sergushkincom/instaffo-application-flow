import { describe, expect, it } from "vitest";
import badJson from "../jobs/bad.json";
import longJson from "../jobs/long.json";
import { parseJob } from "./schema";

describe("parseJob", () => {
  it("keeps the first question when an id is duplicated", () => {
    const job = parseJob({
      id: "j",
      title: "T",
      company: "C",
      language: "en",
      questions: [
        { type: "select", id: "notice_period", question: "First", options: [{ label: "Now", value: "immediately" }] },
        { type: "text", id: "notice_period", question: "Second" },
      ],
    });
    expect(job.questions).toHaveLength(1);
    expect(job.questions[0]?.type).toBe("select");
    expect(job.questions[0]?.question).toBe("First");
  });

  it("drops an unknown type", () => {
    const job = parseJob({
      id: "j",
      title: "T",
      company: "C",
      language: "en",
      questions: [{ type: "rating", id: "typescript_level", question: "Rate it", required: true }],
    });
    expect(job.questions).toHaveLength(0);
  });

  it("ignores a screening rule on the wrong type and keeps the question", () => {
    const job = parseJob({
      id: "j",
      title: "T",
      company: "C",
      language: "de",
      questions: [{ type: "text", id: "country", question: "Land", required: true, must_be_true: true, extra: 1 }],
    });
    expect(job.questions).toHaveLength(1);
    expect(job.questions[0]?.required).toBe(true);
    expect(job.questions[0]?.mustBeTrue).toBeUndefined();
  });

  it("loads bad.json without the duplicate, the rating, or the illegal rule", () => {
    const job = parseJob(badJson);
    expect(job.questions).toHaveLength(12);
    const notices = job.questions.filter((question) => question.id === "notice_period");
    expect(notices).toHaveLength(1);
    expect(notices[0]?.type).toBe("select");
    expect(job.questions.find((question) => question.id === "typescript_level")).toBeUndefined();
    const country = job.questions.find((question) => question.id === "country");
    expect(country?.type).toBe("text");
    expect(country?.mustBeTrue).toBeUndefined();
    expect(country?.required).toBe(true);
    const salary = job.questions.find((question) => question.id === "salary_expectation");
    expect(salary?.min).toBe(0);
    expect(salary?.max).toBe(100_000_000);
    expect(salary?.mustBeBelow).toBe(65000);
  });

  it("keeps a numeric threshold from long.json", () => {
    const salary = parseJob(longJson).questions.find((question) => question.id === "salary_expectation");
    expect(salary?.mustBeBelow).toBe(90000);
  });
});
