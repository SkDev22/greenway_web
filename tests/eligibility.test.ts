import { describe, expect, it } from "vitest";
import { answersFromGoal, answerSnapshot, DEFAULT_FORM, formSchema, makeId, resolveForm, resultFor, type FormConfig } from "@/lib/eligibility-form";

/** The default form plus a nurse branch, as staff would build it in Admin → Eligibility check. */
function withNurseBranch(): FormConfig {
  const f = structuredClone(DEFAULT_FORM);
  f.questions[0]!.options.push({ id: "nurse", label: "Work as a nurse abroad", slug: "nursing", vague: false });
  f.questions.push({
    id: "slnc",
    label: "SLNC registration",
    text: "Are you registered with the Sri Lanka Nursing Council?",
    hint: "",
    options: [
      { id: "yes", label: "Yes", slug: "", vague: false },
      { id: "no", label: "No", slug: "", vague: false },
    ],
    showIf: [{ questionId: "goal", optionIds: ["nurse"] }],
  });
  f.results.splice(0, 0, {
    id: "nurse-ready",
    name: "Nurse – ready",
    when: [
      { questionId: "goal", optionIds: ["nurse"] },
      { questionId: "slnc", optionIds: ["yes"] },
    ],
    tone: "positive",
    title: "Nursing migration",
    message: "Ready to apply",
    ctaLabel: "",
    ctaHref: "",
  });
  return f;
}

describe("eligibility form", () => {
  it("the built-in form is valid", () => {
    expect(formSchema.safeParse(DEFAULT_FORM).success).toBe(true);
  });

  it("gives the same results as the original hard-coded form", () => {
    expect(resultFor(DEFAULT_FORM, { goal: "study-abroad", dest: "japan" }).title).toBe("Student Visa – Japan");
    expect(resultFor(DEFAULT_FORM, { goal: "study-abroad", dest: "not-sure-yet" }).title).toBe("Student Visa – your chosen country");
    expect(resultFor(DEFAULT_FORM, {}).title).toBe("Let’s talk it through");
  });

  it("shows conditional questions only on their branch and drops hidden answers", () => {
    const f = withNurseBranch();
    expect(resolveForm(f, { goal: "study-abroad" }).shown.map((q) => q.id)).not.toContain("slnc");
    expect(resolveForm(f, { goal: "nurse" }).shown.map((q) => q.id)).toContain("slnc");
    expect(resolveForm(f, { goal: "study-abroad", slnc: "yes" }).answers).toEqual({ goal: "study-abroad" });
  });

  it("first matching result wins, and the default catches the rest", () => {
    const f = withNurseBranch();
    expect(resultFor(f, { goal: "nurse", slnc: "yes" }).name).toBe("Nurse – ready");
    expect(resultFor(f, { goal: "nurse", slnc: "no" }).name).toBe("Default");
  });

  it("rejects conditions that point at later questions", () => {
    const f = withNurseBranch();
    f.questions[1]!.showIf = [{ questionId: "slnc", optionIds: ["yes"] }];
    const r = formSchema.safeParse(f);
    expect(r.success).toBe(false);
  });

  it("requires the last result to be the default", () => {
    const f = structuredClone(DEFAULT_FORM);
    f.results.at(-1)!.when = [{ questionId: "goal", optionIds: ["study-abroad"] }];
    expect(formSchema.safeParse(f).success).toBe(false);
  });

  it("?goal= link names preselect the first answer", () => {
    expect(answersFromGoal(DEFAULT_FORM, "travel")).toEqual({ goal: "travel-tourism" });
    expect(answersFromGoal(DEFAULT_FORM, "pr")).toEqual({});
    expect(answersFromGoal(DEFAULT_FORM, "unknown")).toEqual({});
  });

  it("stores answers in question order with readable labels", () => {
    expect(answerSnapshot(DEFAULT_FORM, { budget: "not-sure-yet", goal: "study-abroad", dest: "japan" })).toEqual([
      ["Goal", "Study abroad"],
      ["Destination", "Japan"],
      ["Budget", "Not sure yet"],
    ]);
  });

  it("makes stable, unique IDs from labels", () => {
    expect(makeId("Migrate (PR)", [])).toBe("migrate-pr");
    expect(makeId("Yes", ["yes"])).toBe("yes-2");
    expect(makeId("2–5 years", [])).toMatch(/^a-/);
  });
});

describe("built-in form: study, travel and visit branches", () => {
  const shown = (answers: Record<string, string>) => resolveForm(DEFAULT_FORM, answers).shown.map((q) => q.id);

  it("asks study questions only for study, travel questions only for travel", () => {
    expect(shown({ goal: "study-abroad" })).toEqual(["goal", "dest", "age", "edu", "eng", "budget"]);
    expect(shown({ goal: "travel-tourism" })).toEqual(["goal", "tdest", "party", "when", "before"]);
    expect(shown({ goal: "visit-family" })).toEqual(["goal", "vdest", "when", "before"]);
  });

  it("names the chosen country in each result", () => {
    expect(resultFor(DEFAULT_FORM, { goal: "travel-tourism", tdest: "dubai-uae" }).title).toBe("Tourist Visa – Dubai (UAE)");
    expect(resultFor(DEFAULT_FORM, { goal: "visit-family", vdest: "canada" }).title).toBe("Visitor Visa – Canada");
    expect(resultFor(DEFAULT_FORM, { goal: "visit-family", vdest: "another-country" }).title).toBe("Visitor Visa – the country you’re visiting");
  });
});
