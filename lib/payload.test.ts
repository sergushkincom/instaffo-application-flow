import { describe, expect, it } from "vitest";
import { buildPayload } from "./payload";
import { parseJob } from "./schema";

const job = parseJob({
  id: "job-long",
  title: "Senior Frontend Engineer",
  company: "Nordlicht",
  language: "en",
  questions: [
    { type: "select", id: "notice_period", question: "Notice", options: [{ label: "3 months", value: "3_months" }] },
    { type: "numeric", id: "salary_expectation", question: "Salary", must_be_below: 90000 },
    { type: "boolean", id: "eu_work_permit", question: "EU", must_be_true: true },
    {
      type: "select",
      id: "focus_areas",
      question: "Focus",
      required: false,
      max_choices: 2,
      options: [
        { label: "Frontend", value: "frontend" },
        { label: "Design systems", value: "design_systems" },
      ],
    },
    { type: "text", id: "note", question: "Note", required: false },
    { type: "boolean", id: "willing_to_relocate", question: "Move", required: false },
    { type: "file", id: "cover_letter", question: "Letter", required: false },
  ],
});

describe("buildPayload", () => {
  it("uses values for multi-select and value for everything else", () => {
    const payload = buildPayload(job, {
      notice_period: "3_months",
      salary_expectation: 85000,
      eu_work_permit: true,
      focus_areas: ["frontend", "design_systems"],
      cover_letter: {
        content_type: "application/pdf",
        file_name: "cover_letter.pdf",
        size_bytes: 48211,
      },
    });

    expect(payload.answers).toContainEqual({ id: "notice_period", value: "3_months" });
    expect(payload.answers).toContainEqual({ id: "salary_expectation", value: 85000 });
    expect(payload.answers).toContainEqual({ id: "eu_work_permit", value: true });
    expect(payload.answers).toContainEqual({ id: "focus_areas", values: ["frontend", "design_systems"] });
    expect(payload.answers).toContainEqual({
      id: "cover_letter",
      value: {
        content_type: "application/pdf",
        file_name: "cover_letter.pdf",
        size_bytes: 48211,
      },
    });
    expect(payload.answers.find((answer) => answer.id === "note")).toBeUndefined();
    expect(payload.answers.find((answer) => answer.id === "willing_to_relocate")).toBeUndefined();
    expect(payload.screening).toEqual({ passed: true, failed: [] });
  });

  it("keeps numbers and booleans as JSON types and trims empty text", () => {
    const payload = buildPayload(job, {
      salary_expectation: 95000,
      eu_work_permit: false,
      note: "   ",
    });
    const salary = payload.answers.find((answer) => answer.id === "salary_expectation");
    const permit = payload.answers.find((answer) => answer.id === "eu_work_permit");
    expect(salary && "value" in salary && salary.value).toBe(95000);
    expect(typeof (permit && "value" in permit ? permit.value : null)).toBe("boolean");
    expect(payload.answers.find((answer) => answer.id === "note")).toBeUndefined();
    expect(payload.screening.passed).toBe(false);
    expect(payload.screening.failed).toEqual(["salary_expectation", "eu_work_permit"]);
  });
});
