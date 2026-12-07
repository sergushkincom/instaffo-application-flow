import { describe, expect, it } from "vitest";
import badJson from "../jobs/bad.json";
import longJson from "../jobs/long.json";
import shortJson from "../jobs/short.json";
import profileJson from "../profile.json";
import { inspectFile, MAX_FILE_BYTES } from "./file";
import { formatMoney, formatProfileMonth, parseIntegerInput } from "./format";
import { prefillAll, prefillAnswer } from "./prefill";
import { parseJob } from "./schema";
import { estimateMinutes, groupQuestions, stepProgress } from "./steps";
import { detectQuestionLanguage, stripEmoji } from "./text";
import { validateAnswer } from "./validate";
import type { Profile } from "./types";

const profile = profileJson as Profile;

describe("integers, groups, prefill and files", () => {
  it("parses locale thousands and rejects decimals and exponents", () => {
    expect(parseIntegerInput("95.000", "de")).toEqual({ ok: true, value: 95000 });
    expect(parseIntegerInput("95,000", "en")).toEqual({ ok: true, value: 95000 });
    expect(parseIntegerInput("95000", "en")).toEqual({ ok: true, value: 95000 });
    expect(parseIntegerInput("€95,000", "en")).toEqual({ ok: true, value: 95000 });
    expect(parseIntegerInput("95.000 €", "de")).toEqual({ ok: true, value: 95000 });
    expect(parseIntegerInput("1,5", "de").ok).toBe(false);
    expect(parseIntegerInput("1.5", "en").ok).toBe(false);
    expect(parseIntegerInput("1e3", "en").ok).toBe(false);
    expect(parseIntegerInput("1e3", "de").ok).toBe(false);
    expect(formatMoney(95000, "en")).toBe("€95,000");
    expect(formatMoney(95000, "de")).toBe("95.000 €");
  });

  it("puts heavy questions on their own step", () => {
    expect(groupQuestions(parseJob(longJson).questions).map((group) => group.length)).toEqual([3, 3, 2]);
    const short = groupQuestions(parseJob(shortJson).questions);
    expect(short.map((group) => group.length)).toEqual([2, 1]);
    expect(short[1]?.[0]?.id).toBe("proud_project");
    const bad = groupQuestions(parseJob(badJson).questions);
    expect(bad.find((group) => group.some((question) => question.id === "cover_letter"))).toHaveLength(1);
    expect(bad.find((group) => group.some((question) => question.id === "strengths_weaknesses"))).toHaveLength(1);
    expect(estimateMinutes(parseJob(shortJson).questions)).toBe(2);
    expect(estimateMinutes(parseJob(longJson).questions)).toBe(1);
    const badSteps = groupQuestions(parseJob(badJson).questions).length;
    expect(stepProgress("step", 5, badSteps)).toEqual({ current: 6, total: 7, done: 6 });
    expect(stepProgress("review", 0, badSteps).done).toBe(stepProgress("review", 0, badSteps).total);
    expect(formatProfileMonth("2025-11-04", "en")).toBe("Nov 2025");
    expect(formatProfileMonth("2025-11-04", "de")).toBe("Nov. 2025");
  });

  it("prefills only explicit profile fields", () => {
    const long = parseJob(longJson);
    const answers = prefillAll(long, profile);
    expect(answers.notice_period).toBe("3_months");
    expect(answers.salary_expectation).toBe(95000);
    expect(answers.german_level).toBe("B1");
    expect(answers.years_of_experience).toBe(6);
    const permit = long.questions.find((question) => question.id === "eu_work_permit");
    expect(permit && prefillAnswer(permit, profile)).toBeUndefined();
  });

  it("strips emoji and keeps the recruiter's caps", () => {
    const question = parseJob(shortJson).questions.find((item) => item.id === "proud_project");
    expect(stripEmoji(question?.question ?? "")).toBe(
      "Which frontend project are you most proud of? Tell us what YOU built!",
    );
  });

  it("notices when a question language differs from the job", () => {
    expect(detectQuestionLanguage("Ab wann könnten Sie bei uns starten?", "en")).toBe("de");
    expect(
      detectQuestionLanguage(
        "Which of the following technologies have you used in production? (multiple answers possible)",
        "de",
      ),
    ).toBe("en");
    expect(detectQuestionLanguage("Anrede", "de")).toBe("de");
  });

  it("accepts a pdf under 5 MB and rejects the wrong type", () => {
    const ok = inspectFile("letter.pdf", "application/pdf", 48211);
    expect(ok.ok && ok.meta).toEqual({
      content_type: "application/pdf",
      file_name: "letter.pdf",
      size_bytes: 48211,
    });
    expect(inspectFile("letter.exe", "application/octet-stream", 20).ok).toBe(false);
    expect(inspectFile("letter.pdf", "application/pdf", MAX_FILE_BYTES + 1)).toEqual({
      ok: false,
      error: "file_size",
    });
  });

  it("flags a number under the recruiter minimum as a range error", () => {
    const react = parseJob(badJson).questions.find((question) => question.id === "react_years");
    expect(react && validateAnswer(react, 3, {}, "2026-12-06")).toEqual({
      code: "range",
      min: 5,
      max: 50,
      atLeast: true,
    });
  });
});
