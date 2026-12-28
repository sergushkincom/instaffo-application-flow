import { describe, expect, it } from "vitest";
import { de } from "../i18n/de";
import { en } from "../i18n/en";
import { datePlaceholder, formatDate, formatDateInput, maskDateInput, parseDateInput } from "./format";
import type { Question } from "./types";
import {
  fileStepAction,
  primaryLabel,
  primaryResult,
  resumePhase,
  reviewListIds,
  reviewPrimary,
  scrollDelta,
  secondaryAction,
  shouldShowFieldError,
  showEntryHeader,
  stepDirection,
} from "./ui-rules";

const file = (required: boolean): Question => ({
  type: "file",
  id: "cover_letter",
  question: "Letter",
  required,
});

const optionalText = (id: string): Question => ({
  type: "text",
  id,
  question: "Note",
  required: false,
});

describe("step actions", () => {
  it("drops the later button on a required file and skips an empty optional one", () => {
    expect(fileStepAction(file(true), false)).toBe("block");
    expect(fileStepAction(file(true), true)).toBe("continue");
    expect(fileStepAction(file(false), false)).toBe("skip");
    expect(fileStepAction(file(false), true)).toBe("continue");
  });

  it("labels an empty optional step Skip and any other step Continue", () => {
    expect(primaryLabel([optionalText("a")], {})).toBe("skip");
    expect(en.skipStep).toBe("Skip");
    expect(de.skipStep).toBe("Überspringen");
    expect(primaryLabel([optionalText("a")], { a: "done" })).toBe("continue");
    expect(primaryLabel([{ ...optionalText("a"), required: true }], {})).toBe("continue");
  });

  it("keeps the primary button enabled and points a failed tap at the error or the notice", () => {
    expect(primaryResult({ phase: "step", errorIds: ["salary"], screeningPassed: true })).toBe("focus-error");
    expect(primaryResult({ phase: "step", errorIds: [], screeningPassed: true })).toBe("advance");
    expect(primaryResult({ phase: "review", errorIds: [], screeningPassed: false })).toBe("focus-notice");
    expect(primaryResult({ phase: "review", errorIds: [], screeningPassed: true })).toBe("advance");
    expect(en.screeningSalaryTitle + en.screeningBody + en.salaryMayNotFit).not.toMatch(/90[,.]?000/);
    expect(de.screeningSalaryTitle + de.screeningBody + de.salaryMayNotFit).not.toMatch(/90[,.]?000/);
  });

  it("offers only Back to review while editing, and returns to the step that was left", () => {
    expect(secondaryAction({ phase: "step", stepIndex: 2, editingReview: true })).toBe("back-to-review");
    expect(secondaryAction({ phase: "step", stepIndex: 0, editingReview: true })).toBe("back-to-review");
    expect(secondaryAction({ phase: "step", stepIndex: 2, editingReview: false })).toBe("back");
    expect(secondaryAction({ phase: "step", stepIndex: 0, editingReview: false })).toBeNull();
    expect(showEntryHeader({ type: "step", index: 0 }, false)).toBe(true);
    expect(showEntryHeader({ type: "step", index: 0 }, true)).toBe(false);
    expect(showEntryHeader({ type: "step", index: 1 }, false)).toBe(false);
    expect(showEntryHeader({ type: "review" }, false)).toBe(false);
    expect(primaryLabel([{ type: "select", id: "notice", question: "Notice", required: true }], { notice: "3_months" })).toBe(
      "continue",
    );
    expect(resumePhase({ type: "step", index: 3 })).toEqual({ type: "step", index: 3 });
    expect(resumePhase({ type: "review" })).toEqual({ type: "review" });
    expect(resumePhase(undefined)).toEqual({ type: "step", index: 0 });
  });

  it("does not repeat a blocked answer under the notice", () => {
    const questions = [optionalText("a"), optionalText("salary"), optionalText("c")];
    expect(reviewListIds(questions, ["salary"])).toEqual(["a", "c"]);
  });

  it("slides forward from the right and back from the left", () => {
    expect(stepDirection({ type: "step", index: 0 }, { type: "step", index: 1 }, 3)).toBe(1);
    expect(stepDirection({ type: "step", index: 2 }, { type: "step", index: 1 }, 3)).toBe(-1);
    expect(stepDirection({ type: "step", index: 2 }, { type: "review" }, 3)).toBe(1);
    expect(stepDirection({ type: "review" }, { type: "step", index: 2 }, 3)).toBe(-1);
    expect(stepDirection({ type: "review" }, { type: "step", index: 0 }, 4)).toBe(-1);
    expect(stepDirection({ type: "step", index: 1 }, { type: "step", index: 1 }, 3)).toBe(0);
    expect(stepDirection({ type: "step", index: 1 }, { type: "sent" }, 3)).toBe(0);
    expect(stepDirection({ type: "left" }, { type: "review" }, 3)).toBe(0);
  });

  it("scrolls just enough to clear the sticky footer", () => {
    expect(scrollDelta({ fieldTop: 40, errorBottom: 120, viewTop: 0, viewBottom: 400, padding: 8 })).toBe(0);
    expect(scrollDelta({ fieldTop: 0, errorBottom: 80, viewTop: 20, viewBottom: 400, padding: 8 })).toBe(-28);
    expect(scrollDelta({ fieldTop: 300, errorBottom: 420, viewTop: 0, viewBottom: 400, padding: 8 })).toBe(28);
  });
});

describe("date input language", () => {
  it("accepts a day-first date with a dot or a slash in both languages", () => {
    expect(datePlaceholder("de")).toBe("TT.MM.JJJJ");
    expect(datePlaceholder("en")).toBe("DD/MM/YYYY");
    for (const locale of ["en", "de"] as const) {
      expect(parseDateInput("01.02.2027", locale)).toEqual({ ok: true, value: "2027-02-01" });
      expect(parseDateInput("01/02/2027", locale)).toEqual({ ok: true, value: "2027-02-01" });
      expect(parseDateInput("01-02-2027", locale)).toEqual({ ok: true, value: "2027-02-01" });
    }
    expect(maskDateInput("01022027", "de")).toBe("01.02.2027");
    expect(maskDateInput("01022027", "en")).toBe("01/02/2027");
    expect(parseDateInput(maskDateInput("01022027", "en"), "en")).toEqual({ ok: true, value: "2027-02-01" });
    expect(parseDateInput("01.02.20271", "en")).toEqual({ ok: false, reason: "invalid" });
    expect(en.errors.invalidDate).toContain("DD/MM/YYYY");
    expect(de.errors.invalidDate).toContain("TT.MM.JJJJ");
    expect(formatDate("2027-02-01", "de")).toBe("1. Februar 2027");
    expect(formatDate("2027-02-01", "en")).toBe("1 February 2027");
    expect(formatDateInput("2027-02-01", "de")).toBe("01.02.2027");
    expect(formatDateInput("2027-02-01", "en")).toBe("01/02/2027");
    expect(parseDateInput("32.01.2026", "de")).toEqual({ ok: false, reason: "invalid" });
    expect(parseDateInput("7.12", "de")).toEqual({ ok: false, reason: "incomplete" });
  });

  it("keeps an empty required field quiet until Continue, and a blocked review is not a dead send", () => {
    expect(shouldShowFieldError({ code: "required", attempted: false, touched: false, dirty: false })).toBe(false);
    expect(shouldShowFieldError({ code: "required", attempted: true, touched: false, dirty: false })).toBe(true);
    expect(shouldShowFieldError({ code: "required", attempted: false, touched: true, dirty: true })).toBe(true);
    expect(reviewPrimary(false)).toBe("change-salary");
    expect(reviewPrimary(true)).toBe("send");
    expect(en.changeSalary).toBe("Change salary");
    expect(de.changeSalary).toBe("Gehalt ändern");
  });

  it("keeps the send morph and the next-step lines in both languages", () => {
    expect(en.sending).toBe("Sending application");
    expect(de.sending).toBe("Bewerbung wird gesendet");
    expect(en.nextTitle).toBe("What happens next");
    expect(de.nextTitle).toBe("Wie es weitergeht");
    expect(en.nextSteps("Kranich Health GmbH")).toHaveLength(3);
    expect(de.nextSteps("Kranich Health GmbH")).toHaveLength(3);
    expect(en.nextSteps("Kranich Health GmbH")[0]).toContain("Kranich Health GmbH");
    expect(de.nextSteps("Kranich Health GmbH")[0]).toContain("Kranich Health GmbH");
    expect(en.nextSteps("Kranich Health GmbH").join(" ")).toMatch(/stay on this device/);
    expect(de.nextSteps("Kranich Health GmbH").join(" ")).toMatch(/diesem Gerät/);
    expect(en.nextSteps("Kranich Health GmbH")[0]).toContain("answers you checked");
    expect(de.nextSteps("Kranich Health GmbH")[0]).toContain("Antworten, die du geprüft hast");
  });
});
