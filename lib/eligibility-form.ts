import { z } from "zod";

/*
 * Eligibility check form: questions, "show only if" conditions and result rules.
 * Shared by the public form (browser), the server (re-checks every submission) and the
 * admin builder (Admin → Eligibility check). Plan: docs/BACKEND-PLAN.md, Phase 5.
 *
 * Answers are stored as { questionId: optionId }. IDs never change after creation, so
 * staff can rename questions and answers without breaking rules.
 */

/* ---------- Schema ---------- */

const ID = /^[a-z][a-z0-9-]{0,39}$/;
const id = z.string().regex(ID, "Use lowercase letters, numbers and dashes");

export const conditionSchema = z.object({
  questionId: id,
  optionIds: z.array(id).min(1, "Tick at least one answer"),
});

export const optionSchema = z.object({
  id,
  label: z.string().trim().min(1, "Write the answer text").max(60, "Keep answers under 60 characters"),
  /** Link name for ads and buttons, e.g. "nursing" → /eligibility?goal=nursing (first question only) */
  slug: z.union([z.literal(""), z.string().regex(/^[a-z0-9-]{1,30}$/, "Lowercase letters, numbers and dashes only")]).default(""),
  /** "Not sure yet"-style answers: result text uses the fallback instead of this label */
  vague: z.boolean().default(false),
});

export const questionSchema = z.object({
  id,
  /** Short name for the progress list and enquiry details, e.g. "Destination" */
  label: z.string().trim().min(1, "Give the question a short name").max(30, "Keep the short name under 30 characters"),
  text: z.string().trim().min(3, "Write the question").max(140, "Keep the question under 140 characters"),
  hint: z.string().trim().max(200).default(""),
  options: z.array(optionSchema).min(2, "Give at least two answers").max(12, "Use at most 12 answers"),
  /** Show this question only if ALL conditions match (each refers to an earlier question) */
  showIf: z.array(conditionSchema).max(5).default([]),
});

export const RESULT_TONES = ["positive", "neutral"] as const;

export const resultSchema = z.object({
  id,
  /** Internal name, used in reports, e.g. "Nurse – ready to apply" */
  name: z.string().trim().min(1, "Give the result a name").max(60),
  /** ALL conditions must match. The last result has none: it's the default. */
  when: z.array(conditionSchema).max(8).default([]),
  tone: z.enum(RESULT_TONES).default("positive"),
  title: z.string().trim().min(3, "Write a title").max(90, "Keep the title under 90 characters"),
  message: z.string().trim().min(3, "Write a message").max(500, "Keep the message under 500 characters"),
  ctaLabel: z.string().trim().max(40).default(""),
  ctaHref: z
    .string()
    .trim()
    .default("")
    .refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "Use a page on this site (starting with /) or a full https:// link"),
});

export const formSchema = z
  .object({
    questions: z.array(questionSchema).min(1, "Add at least one question").max(15, "Use at most 15 questions"),
    results: z.array(resultSchema).min(1),
  })
  .superRefine((form, ctx) => {
    const qIndex = new Map<string, number>();
    form.questions.forEach((q, i) => {
      if (qIndex.has(q.id)) ctx.addIssue({ code: "custom", path: ["questions", i, "id"], message: `Two questions share the ID “${q.id}”` });
      qIndex.set(q.id, i);
      const optIds = new Set<string>();
      q.options.forEach((o, j) => {
        if (optIds.has(o.id)) ctx.addIssue({ code: "custom", path: ["questions", i, "options", j, "id"], message: `“${q.label}” has two answers with the same ID` });
        optIds.add(o.id);
      });
    });

    const checkConditions = (conds: z.infer<typeof conditionSchema>[], path: (string | number)[], where: string, before?: number) => {
      conds.forEach((c, k) => {
        const qi = qIndex.get(c.questionId);
        if (qi === undefined) {
          ctx.addIssue({ code: "custom", path: [...path, k], message: `${where}: a condition refers to a deleted question` });
          return;
        }
        if (before !== undefined && qi >= before) {
          ctx.addIssue({ code: "custom", path: [...path, k], message: `${where}: “Show only if” can only use questions that come earlier` });
        }
        const q = form.questions[qi]!;
        for (const oid of c.optionIds) {
          if (!q.options.some((o) => o.id === oid)) ctx.addIssue({ code: "custom", path: [...path, k], message: `${where}: a condition refers to a deleted answer of “${q.label}”` });
        }
      });
    };

    form.questions.forEach((q, i) => checkConditions(q.showIf, ["questions", i, "showIf"], `Question “${q.label}”`, i));
    form.results.forEach((r, i) => checkConditions(r.when, ["results", i, "when"], `Result “${r.name}”`));

    const last = form.results.at(-1);
    if (last && last.when.length > 0) ctx.addIssue({ code: "custom", path: ["results", form.results.length - 1], message: "The last result must be the default (no conditions)" });

    const rIds = new Set<string>();
    form.results.forEach((r, i) => {
      if (rIds.has(r.id)) ctx.addIssue({ code: "custom", path: ["results", i, "id"], message: `Two results share the ID “${r.id}”` });
      rIds.add(r.id);
    });

    const slugs = new Set<string>();
    form.questions[0]?.options.forEach((o, j) => {
      if (!o.slug) return;
      if (slugs.has(o.slug)) ctx.addIssue({ code: "custom", path: ["questions", 0, "options", j, "slug"], message: `Link name “${o.slug}” is used twice` });
      slugs.add(o.slug);
    });
  });

export type FormConfig = z.infer<typeof formSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Option = z.infer<typeof optionSchema>;
export type Condition = z.infer<typeof conditionSchema>;
export type ResultRule = z.infer<typeof resultSchema>;
/** questionId → optionId */
export type Answers = Record<string, string>;

/* ---------- Engine ---------- */

/**
 * Walks the questions in order: a question is shown only if its conditions match answers to
 * earlier *shown* questions. Returns the shown questions and the answers that still count
 * (answers to questions that became hidden are dropped).
 */
export function resolveForm(form: FormConfig, answers: Answers) {
  const active: Answers = {};
  const shown: Question[] = [];
  for (const q of form.questions) {
    if (!q.showIf.every((c) => c.optionIds.includes(active[c.questionId] ?? ""))) continue;
    shown.push(q);
    const a = answers[q.id];
    if (a && q.options.some((o) => o.id === a)) active[q.id] = a;
  }
  return { shown, answers: active };
}

/** The first result whose conditions all match (the default always matches). */
export function matchResult(form: FormConfig, answers: Answers): ResultRule {
  const { answers: active } = resolveForm(form, answers);
  return form.results.find((r) => r.when.every((c) => c.optionIds.includes(active[c.questionId] ?? ""))) ?? form.results.at(-1)!;
}

/** "{dest}" → the chosen answer; "{dest|your chosen country}" → fallback when unanswered or a "not sure" answer. */
export function renderText(text: string, form: FormConfig, answers: Answers) {
  return text.replace(/\{([a-z][a-z0-9-]*)(?:\|([^}]*))?\}/g, (_, qid: string, fallback = "") => {
    const q = form.questions.find((x) => x.id === qid);
    const o = q?.options.find((x) => x.id === answers[qid]);
    return o && !o.vague ? o.label : fallback;
  });
}

export type ShownResult = { name: string; tone: ResultRule["tone"]; title: string; message: string; ctaLabel: string; ctaHref: string };

export function resultFor(form: FormConfig, answers: Answers): ShownResult {
  const { answers: active } = resolveForm(form, answers);
  const r = matchResult(form, active);
  return { name: r.name, tone: r.tone, title: renderText(r.title, form, active), message: renderText(r.message, form, active), ctaLabel: r.ctaLabel, ctaHref: r.ctaHref };
}

/** Readable, ordered copy of the answers for the enquiry: [["Destination", "Japan"], …] (stays readable after edits). */
export function answerSnapshot(form: FormConfig, answers: Answers): [string, string][] {
  const { shown, answers: active } = resolveForm(form, answers);
  const out: [string, string][] = [];
  for (const q of shown) {
    const o = q.options.find((x) => x.id === active[q.id]);
    if (o) out.push([q.label, o.label]);
  }
  return out;
}

/** ?goal=nursing → preselect that answer on the first question. */
export function answersFromGoal(form: FormConfig, goal?: string): Answers {
  const first = form.questions[0];
  const o = goal ? first?.options.find((x) => x.slug && x.slug === goal) : undefined;
  return first && o ? { [first.id]: o.id } : {};
}

/** "Up to LKR 5 million" → "up-to-lkr-5-million" (unique among `taken`) */
export function makeId(label: string, taken: Iterable<string>) {
  const used = new Set(taken);
  let base = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "item";
  if (!/^[a-z]/.test(base)) base = `a-${base}`.slice(0, 30);
  let candidate = base;
  for (let n = 2; used.has(candidate); n++) candidate = `${base}-${n}`;
  return candidate;
}

/* ---------- Default form (what the site used before the builder) ---------- */

const opts = (labels: string[], extra: Record<string, Partial<Option>> = {}): Option[] => {
  const taken: string[] = [];
  return labels.map((label) => {
    const oid = makeId(label, taken);
    taken.push(oid);
    return { id: oid, label, slug: "", vague: false, ...extra[label] };
  });
};

const STUDY_COUNTRIES = ["Japan", "South Korea", "United Kingdom", "Ireland", "Austria", "Canada", "Sweden"];
const TOURIST_COUNTRIES = ["Dubai (UAE)", "Malaysia", "India", "Vietnam", "China", "Japan", "Thailand", "Turkey", "Egypt", "South Korea", "Philippines"];

const onlyIf = (...optionIds: string[]) => [{ questionId: "goal", optionIds }];

export const DEFAULT_FORM: FormConfig = {
  questions: [
    {
      id: "goal",
      label: "Goal",
      text: "What is your goal?",
      hint: "Pick the one that fits best. You can talk through the details with a consultant.",
      options: opts(["Study abroad", "Travel / tourism", "Visit family"], {
        "Study abroad": { slug: "study" },
        "Travel / tourism": { slug: "travel" },
        "Visit family": { slug: "visit" },
      }),
      showIf: [],
    },
    /* ---------- Study ---------- */
    {
      id: "dest",
      label: "Destination",
      text: "Where would you like to study?",
      hint: "",
      options: opts([...STUDY_COUNTRIES, "Not sure yet"], { "Not sure yet": { vague: true } }),
      showIf: onlyIf("study-abroad"),
    },
    { id: "age", label: "Age", text: "How old are you?", hint: "", options: opts(["Under 18", "18–24", "25–34", "35+"]), showIf: onlyIf("study-abroad") },
    { id: "edu", label: "Education", text: "What is your highest education?", hint: "", options: opts(["O/L", "A/L", "Diploma", "Degree", "Master’s", "Other"]), showIf: onlyIf("study-abroad") },
    { id: "eng", label: "English test", text: "Have you taken an English test?", hint: "", options: opts(["IELTS 6.5+", "IELTS under 6.5", "PTE", "Not yet"]), showIf: onlyIf("study-abroad") },
    {
      id: "budget",
      label: "Budget",
      text: "What is your yearly budget for study and living?",
      hint: "A rough guide is fine.",
      options: opts(["Need a scholarship", "Up to LKR 5 million", "LKR 5 million or more", "Not sure yet"], { "Not sure yet": { vague: true } }),
      showIf: onlyIf("study-abroad"),
    },
    /* ---------- Travel ---------- */
    {
      id: "tdest",
      label: "Destination",
      text: "Where would you like to travel?",
      hint: "",
      options: opts([...TOURIST_COUNTRIES, "Not sure yet"], { "Not sure yet": { vague: true } }),
      showIf: onlyIf("travel-tourism"),
    },
    {
      id: "party",
      label: "Travelling with",
      text: "Who is travelling?",
      hint: "",
      options: opts(["Just me", "Me and my partner", "Family with children", "A group of friends or pilgrims"]),
      showIf: onlyIf("travel-tourism"),
    },
    /* ---------- Visit family ---------- */
    {
      id: "vdest",
      label: "Destination",
      text: "Which country is your family or friend in?",
      hint: "",
      options: opts([...STUDY_COUNTRIES, "Another country"], { "Another country": { vague: true } }),
      showIf: onlyIf("visit-family"),
    },
    /* ---------- Travel and visit ---------- */
    {
      id: "when",
      label: "Travel date",
      text: "When are you planning to travel?",
      hint: "",
      options: opts(["Within a month", "In 1–3 months", "More than 3 months away", "Not sure yet"], { "Not sure yet": { vague: true } }),
      showIf: onlyIf("travel-tourism", "visit-family"),
    },
    {
      id: "before",
      label: "Travelled before",
      text: "Have you travelled abroad before?",
      hint: "Your travel history helps us plan a strong application.",
      options: opts(["Yes, several times", "Yes, once", "No, this is my first trip"]),
      showIf: onlyIf("travel-tourism", "visit-family"),
    },
  ],
  results: [
    {
      id: "student",
      name: "Student visa",
      when: onlyIf("study-abroad"),
      tone: "positive",
      title: "Student Visa – {dest|your chosen country}",
      message: "Based on your education and English test, a student pathway looks possible. We’ll suggest courses, intakes and scholarships.",
      ctaLabel: "",
      ctaHref: "",
    },
    {
      id: "tourist",
      name: "Tourist visa",
      when: onlyIf("travel-tourism"),
      tone: "positive",
      title: "Tourist Visa – {tdest|your chosen country}",
      message: "We’ll give you a clear document checklist for your trip, review your application and help with any appointments.",
      ctaLabel: "",
      ctaHref: "",
    },
    {
      id: "visitor",
      name: "Visitor visa",
      when: onlyIf("visit-family"),
      tone: "positive",
      title: "Visitor Visa – {vdest|the country you’re visiting}",
      message: "We’ll help you prepare invitation, financial and travel documents.",
      ctaLabel: "",
      ctaHref: "",
    },
    {
      id: "default",
      name: "Default",
      when: [],
      tone: "neutral",
      title: "Let’s talk it through",
      message: "Your situation needs a closer look. A consultant will go through your options with you, free of charge.",
      ctaLabel: "",
      ctaHref: "",
    },
  ],
};
