"use client";

import { useMemo, useState, useTransition } from "react";
import { discardDraft, publishDraft, restoreVersion, saveDraft, type BuilderResult } from "@/app/admin/(console)/eligibility/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowUpRightIcon, CheckIcon, CompassIcon } from "@/components/icons";
import { adminControl, formatDateTime, Notice, Panel } from "@/components/admin/ui";
import {
  formSchema,
  makeId,
  resolveForm,
  resultFor,
  RESULT_TONES,
  type Answers,
  type Condition,
  type FormConfig,
  type Option,
  type Question,
  type ResultRule,
} from "@/lib/eligibility-form";
import { cn } from "@/lib/utils";

type Version = { id: number; status: "draft" | "published" | "archived"; note: string | null; createdAt: string; updatedAt: string; publishedAt: string | null; publishedByName: string | null };
type Tab = "questions" | "results" | "test" | "versions";

const input = cn(adminControl, "w-full");
const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
};

/** Where a question (or one of its answers) is used, so deleting it doesn't silently break rules. */
function usages(form: FormConfig, questionId: string, optionId?: string) {
  const hit = (c: Condition) => c.questionId === questionId && (!optionId || c.optionIds.includes(optionId));
  return [
    ...form.questions.filter((q) => q.showIf.some(hit)).map((q) => `question “${q.label}”`),
    ...form.results.filter((r) => r.when.some(hit)).map((r) => `result “${r.name}”`),
  ];
}

export function EligibilityBuilder({
  initial,
  hasDraft,
  draftUpdatedAt,
  publishedVersion,
  versions,
  canPublish,
}: {
  initial: FormConfig;
  hasDraft: boolean;
  draftUpdatedAt: string | null;
  publishedVersion: number;
  versions: Version[];
  canPublish: boolean;
}) {
  const [form, setForm] = useState<FormConfig>(initial);
  const [savedJson, setSavedJson] = useState(JSON.stringify(initial));
  // When the saved form changes on the server (discard, restore, or another person's save),
  // load it, without remounting, so confirmation messages stay on screen.
  const initialJson = JSON.stringify(initial);
  const [lastInitial, setLastInitial] = useState(initialJson);
  if (initialJson !== lastInitial) {
    setLastInitial(initialJson);
    setForm(initial);
    setSavedJson(initialJson);
  }
  const [tab, setTab] = useState<Tab>("questions");
  const [feedback, setFeedback] = useState<BuilderResult | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(form) !== savedJson;

  const run = (fn: () => Promise<BuilderResult>, onOk?: () => void) =>
    start(async () => {
      setFeedback(null);
      const r = await fn();
      setFeedback(r);
      if (r.ok) onOk?.();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  const save = () => {
    // Same checks as the server, so mistakes show before saving
    const parsed = formSchema.safeParse(form);
    if (!parsed.success) {
      setFeedback({ ok: false, errors: [...new Set(parsed.error.issues.map((i) => i.message))] });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    run(() => saveDraft(parsed.data), () => setSavedJson(JSON.stringify(form)));
  };

  const publish = () => {
    const note = window.prompt("Publish this draft to the website?\n\nOptional: a short note about what changed (e.g. “Added nursing questions”).", "");
    if (note === null) return;
    run(() => publishDraft(note));
  };

  const status = dirty
    ? { tone: "warning" as const, text: "Unsaved changes. Save the draft before previewing or publishing." }
    : hasDraft
      ? { tone: "info" as const, text: `Draft saved${draftUpdatedAt ? ` ${formatDateTime(draftUpdatedAt)}` : ""}. Not live yet: preview it, then ${canPublish ? "publish" : "ask an admin to publish"}.` }
      : { tone: "success" as const, text: publishedVersion ? `You're looking at the live version (v${publishedVersion}). Changes are saved as a draft first.` : "You're looking at the built-in form. Changes are saved as a draft first." };

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-2 border-b border-[#E6E2D8] bg-[#F6F5F1]/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <Button onClick={save} disabled={pending || !dirty}>{pending ? "Working…" : "Save draft"}</Button>
        <a
          href="/eligibility?preview=draft"
          target="_blank"
          rel="noopener"
          aria-disabled={dirty || !hasDraft || undefined}
          className={cn(adminControl, "inline-flex items-center gap-1.5 font-semibold no-underline hover:bg-white", (dirty || !hasDraft) && "pointer-events-none opacity-50")}
        >
          Preview draft <ArrowUpRightIcon size={15} />
        </a>
        {canPublish && (
          <Button variant="deep" onClick={publish} disabled={pending || dirty || !hasDraft}>Publish</Button>
        )}
        {hasDraft && (
          <button type="button" disabled={pending} onClick={() => window.confirm("Discard the draft and go back to the live version?") && run(() => discardDraft())} className="ml-auto text-sm font-semibold text-error underline">
            Discard draft
          </button>
        )}
      </div>

      <Notice tone={status.tone}>{status.text}</Notice>
      {feedback?.ok && feedback.message && <Notice tone="success">{feedback.message}</Notice>}
      {feedback && !feedback.ok && (
        <Notice tone="error">
          <strong className="block">Please fix these before saving:</strong>
          <ul className="mt-1 list-disc pl-5">{feedback.errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </Notice>
      )}

      {/* Tabs */}
      <div role="tablist" aria-label="Builder sections" className="flex w-fit flex-wrap rounded-[10px] bg-[#EDEAE2] p-[3px]">
        {([
          ["questions", `Questions (${form.questions.length})`],
          ["results", `Results (${form.results.length})`],
          ["test", "Test answers"],
          ["versions", "Versions"],
        ] as const).map(([id, label]) => (
          <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cn("rounded-[8px] px-3.5 py-2 text-[13px] font-semibold", tab === id ? "bg-white text-heading shadow-sm" : "text-muted hover:text-heading")}>
            {label}
          </button>
        ))}
      </div>

      {tab === "questions" && <QuestionsTab form={form} setForm={setForm} />}
      {tab === "results" && <ResultsTab form={form} setForm={setForm} />}
      {tab === "test" && <TestTab form={form} />}
      {tab === "versions" && <VersionsTab versions={versions} pending={pending} onRestore={(id) => window.confirm(`Copy version ${id} into the draft? Your current draft will be replaced.`) && run(() => restoreVersion(id))} />}
    </div>
  );
}

/* ---------- Conditions ---------- */

function ConditionsEditor({ conditions, onChange, questions, emptyText }: { conditions: Condition[]; onChange: (c: Condition[]) => void; questions: Question[]; emptyText: string }) {
  if (questions.length === 0) return <p className="text-sm text-muted">No earlier questions to depend on.</p>;
  const update = (i: number, patch: Partial<Condition>) => onChange(conditions.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <div className="flex flex-col gap-2.5">
      {conditions.length === 0 && <p className="text-sm text-muted">{emptyText}</p>}
      {conditions.map((c, i) => {
        const q = questions.find((x) => x.id === c.questionId);
        return (
          <div key={i} className="rounded-xl border border-[#E6E2D8] bg-[#FBFAF6] p-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {i > 0 && <span className="font-semibold text-muted">AND</span>}
              <select aria-label="Question" value={c.questionId} onChange={(e) => update(i, { questionId: e.target.value, optionIds: [] })} className={cn(adminControl, "h-10")}>
                {questions.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
              <span className="text-muted">is any of</span>
              <button type="button" onClick={() => onChange(conditions.filter((_, j) => j !== i))} className="ml-auto text-[13px] font-semibold text-error underline">Remove</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {q?.options.map((o) => {
                const on = c.optionIds.includes(o.id);
                return (
                  <label key={o.id} className={cn("flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]", on ? "border-primary bg-mint font-semibold" : "border-[#DAD5C8] bg-white")}>
                    <input type="checkbox" checked={on} onChange={() => update(i, { optionIds: on ? c.optionIds.filter((x) => x !== o.id) : [...c.optionIds, o.id] })} className="size-4 accent-primary" />
                    {o.label}
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
      <button type="button" onClick={() => onChange([...conditions, { questionId: questions[0]!.id, optionIds: [] }])} className="self-start text-sm font-semibold text-primary underline">
        Add condition
      </button>
    </div>
  );
}

const conditionSummary = (form: FormConfig, conds: Condition[]) =>
  conds
    .map((c) => {
      const q = form.questions.find((x) => x.id === c.questionId);
      const labels = c.optionIds.map((id) => q?.options.find((o) => o.id === id)?.label ?? "?");
      return `${q?.label ?? "?"} = ${labels.join(" / ") || "…"}`;
    })
    .join("  AND  ");

/* ---------- Questions ---------- */

function QuestionsTab({ form, setForm }: { form: FormConfig; setForm: React.Dispatch<React.SetStateAction<FormConfig>> }) {
  const [open, setOpen] = useState<string | null>(null);
  const setQ = (i: number, q: Question) => setForm((f) => ({ ...f, questions: f.questions.map((x, j) => (j === i ? q : x)) }));

  const addQuestion = () => {
    const newId = makeId("question", form.questions.map((q) => q.id));
    setForm((f) => ({
      ...f,
      questions: [
        ...f.questions,
        { id: newId, label: "New question", text: "Write your question here?", hint: "", showIf: [], options: [{ id: "yes", label: "Yes", slug: "", vague: false }, { id: "no", label: "No", slug: "", vague: false }] },
      ],
    }));
    setOpen(newId);
  };

  const remove = (i: number) => {
    const q = form.questions[i]!;
    const used = usages(form, q.id);
    if (used.length) return window.alert(`“${q.label}” is used in ${used.join(", ")}. Remove those conditions first.`);
    if (window.confirm(`Delete the question “${q.label}”?`)) setForm((f) => ({ ...f, questions: f.questions.filter((_, j) => j !== i) }));
  };

  const moveQ = (i: number, to: number) => {
    const q = form.questions[i]!;
    // A question can't move above a question it depends on, nor below one that depends on it
    const next = move(form.questions, i, to);
    const bad = next.some((x, idx) => x.showIf.some((c) => next.findIndex((y) => y.id === c.questionId) >= idx));
    if (bad) return window.alert(`“${q.label}” can't move there: “Show only if” rules must refer to earlier questions.`);
    setForm((f) => ({ ...f, questions: next }));
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">One question per screen, in this order. Use “Show only if” to ask some questions only for certain answers (for example, nursing questions only when the goal is nursing).</p>
      {form.questions.map((q, i) => (
        <QuestionCard
          key={q.id}
          q={q}
          index={i}
          form={form}
          open={open === q.id}
          onToggle={() => setOpen(open === q.id ? null : q.id)}
          onChange={(nq) => setQ(i, nq)}
          onRemove={() => remove(i)}
          onMove={(to) => moveQ(i, to)}
        />
      ))}
      <Button variant="outline" onClick={addQuestion} disabled={form.questions.length >= 15} className="self-start">Add question</Button>
    </div>
  );
}

function QuestionCard({ q, index, form, open, onToggle, onChange, onRemove, onMove }: {
  q: Question; index: number; form: FormConfig; open: boolean; onToggle: () => void; onChange: (q: Question) => void; onRemove: () => void; onMove: (to: number) => void;
}) {
  const isFirst = index === 0;
  const setOpt = (j: number, patch: Partial<Option>) => onChange({ ...q, options: q.options.map((o, k) => (k === j ? { ...o, ...patch } : o)) });
  const removeOpt = (j: number) => {
    const o = q.options[j]!;
    const used = usages(form, q.id, o.id);
    if (used.length) return window.alert(`“${o.label}” is used in ${used.join(", ")}. Remove it from those conditions first.`);
    onChange({ ...q, options: q.options.filter((_, k) => k !== j) });
  };
  const addOpt = () => onChange({ ...q, options: [...q.options, { id: makeId("answer", q.options.map((o) => o.id)), label: "", slug: "", vague: false }] });

  return (
    <div className="rounded-2xl border border-[#E6E2D8] bg-white">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-mint text-sm font-bold text-primary">{index + 1}</span>
          <span className="min-w-0">
            <strong className="block truncate text-heading">{q.label} <span className="font-normal text-muted">· {q.text}</span></strong>
            <span className="text-[12px] text-muted">
              {q.options.length} answers{q.showIf.length > 0 && <> · <span className="font-semibold text-gold-text">Only if {conditionSummary(form, q.showIf)}</span></>}
            </span>
          </span>
        </button>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => onMove(index - 1)} className={cn(adminControl, "h-9 px-2.5 disabled:opacity-30")}>↑</button>
          <button type="button" aria-label="Move down" disabled={index === form.questions.length - 1} onClick={() => onMove(index + 1)} className={cn(adminControl, "h-9 px-2.5 disabled:opacity-30")}>↓</button>
          <button type="button" onClick={onToggle} className={cn(adminControl, "h-9 font-semibold")}>{open ? "Close" : "Edit"}</button>
        </div>
      </div>

      {open && (
        <div className="flex flex-col gap-4 border-t border-[#EEEAE0] px-4 py-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[200px_minmax(0,1fr)]">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Short name
              <input value={q.label} onChange={(e) => onChange({ ...q, label: e.target.value })} className={input} maxLength={30} />
              <span className="text-[12px] font-normal text-muted">Progress list and enquiry details</span>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Question
              <input value={q.text} onChange={(e) => onChange({ ...q, text: e.target.value })} className={input} maxLength={140} />
            </label>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Help text <span className="font-normal text-muted">(optional)</span>
            <input value={q.hint} onChange={(e) => onChange({ ...q, hint: e.target.value })} className={input} maxLength={200} />
          </label>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Answers</h3>
            <div className="flex flex-col gap-2">
              {q.options.map((o, j) => (
                <div key={o.id} className="flex flex-wrap items-center gap-2">
                  <input aria-label={`Answer ${j + 1}`} value={o.label} placeholder="Answer text" onChange={(e) => setOpt(j, { label: e.target.value })} className={cn(adminControl, "min-w-0 flex-[1_1_220px]")} maxLength={60} />
                  {isFirst && (
                    <span className="flex items-center gap-1 text-[13px] text-muted">
                      ?goal=
                      <input aria-label={`Link name for ${o.label}`} value={o.slug} placeholder="link name" onChange={(e) => setOpt(j, { slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} className={cn(adminControl, "h-10 w-32")} />
                    </span>
                  )}
                  <label className="flex items-center gap-1.5 text-[13px] text-muted" title="Result text uses the fallback (e.g. “your chosen country”) instead of this answer">
                    <input type="checkbox" checked={o.vague} onChange={(e) => setOpt(j, { vague: e.target.checked })} className="size-4 accent-primary" />
                    “Not sure” answer
                  </label>
                  <button type="button" disabled={q.options.length <= 2} onClick={() => removeOpt(j)} className="text-[13px] font-semibold text-error underline disabled:opacity-30">Remove</button>
                </div>
              ))}
              <button type="button" onClick={addOpt} disabled={q.options.length >= 12} className="self-start text-sm font-semibold text-primary underline">Add answer</button>
            </div>
            {isFirst && <p className="mt-2 text-[12px] text-muted">Link names let ads and buttons open the check with an answer already chosen, e.g. /eligibility?goal=nursing.</p>}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Show only if</h3>
            <ConditionsEditor
              conditions={q.showIf}
              onChange={(showIf) => onChange({ ...q, showIf })}
              questions={form.questions.slice(0, index)}
              emptyText="Always shown."
            />
          </div>

          <div className="flex justify-between border-t border-[#EEEAE0] pt-3 text-[12px] text-muted">
            <span>ID: <code>{q.id}</code> (use <code>{`{${q.id}}`}</code> in result text to insert the answer)</span>
            <button type="button" onClick={onRemove} className="text-sm font-semibold text-error underline">Delete question</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Results ---------- */

function ResultsTab({ form, setForm }: { form: FormConfig; setForm: React.Dispatch<React.SetStateAction<FormConfig>> }) {
  const [open, setOpen] = useState<string | null>(null);
  const last = form.results.length - 1;
  const setR = (i: number, r: ResultRule) => setForm((f) => ({ ...f, results: f.results.map((x, j) => (j === i ? r : x)) }));

  const add = () => {
    const id = makeId("result", form.results.map((r) => r.id));
    const r: ResultRule = { id, name: "New result", when: [{ questionId: form.questions[0]!.id, optionIds: [] }], tone: "positive", title: "Title shown to the visitor", message: "What happens next…", ctaLabel: "", ctaHref: "" };
    setForm((f) => ({ ...f, results: [...f.results.slice(0, -1), r, f.results.at(-1)!] }));
    setOpen(id);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">Checked from the top: the <strong>first</strong> result whose conditions all match is shown. Put specific results above general ones. The last result is the default for everyone else.</p>
      {form.results.map((r, i) => (
        <div key={r.id} className="rounded-2xl border border-[#E6E2D8] bg-white">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full", r.tone === "positive" ? "bg-mint text-primary" : "bg-cream text-gold-text")}>
                {r.tone === "positive" ? <CheckIcon size={16} /> : <CompassIcon size={16} />}
              </span>
              <span className="min-w-0">
                <strong className="block truncate text-heading">{r.name}{i === last && <Badge variant="neutral" className="ml-2">Default</Badge>}</strong>
                <span className="block truncate text-[12px] text-muted">{i === last ? "Everyone who matches nothing above" : `When ${conditionSummary(form, r.when) || "…"}`}</span>
              </span>
            </button>
            {i !== last && (
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => setForm((f) => ({ ...f, results: move(f.results, i, i - 1) }))} className={cn(adminControl, "h-9 px-2.5 disabled:opacity-30")}>↑</button>
                <button type="button" aria-label="Move down" disabled={i >= last - 1} onClick={() => setForm((f) => ({ ...f, results: move(f.results, i, i + 1) }))} className={cn(adminControl, "h-9 px-2.5 disabled:opacity-30")}>↓</button>
              </div>
            )}
            <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className={cn(adminControl, "h-9 font-semibold")}>{open === r.id ? "Close" : "Edit"}</button>
          </div>

          {open === r.id && (
            <div className="flex flex-col gap-4 border-t border-[#EEEAE0] px-4 py-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_200px]">
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Internal name
                  <input value={r.name} onChange={(e) => setR(i, { ...r, name: e.target.value })} className={input} maxLength={60} />
                  <span className="text-[12px] font-normal text-muted">Shown to staff on the enquiry, e.g. “Nurse – ready to apply”</span>
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Style
                  <select value={r.tone} onChange={(e) => setR(i, { ...r, tone: e.target.value as ResultRule["tone"] })} className={input}>
                    {RESULT_TONES.map((t) => <option key={t} value={t}>{t === "positive" ? "Good news (green)" : "Suggestion (neutral)"}</option>)}
                  </select>
                </label>
              </div>

              {i !== last && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Show this result when</h3>
                  <ConditionsEditor conditions={r.when} onChange={(when) => setR(i, { ...r, when })} questions={form.questions} emptyText="No conditions: this would match everyone. Add at least one." />
                </div>
              )}

              <label className="flex flex-col gap-1.5 text-sm font-semibold">Title
                <input value={r.title} onChange={(e) => setR(i, { ...r, title: e.target.value })} className={input} maxLength={90} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Message
                <textarea value={r.message} rows={3} onChange={(e) => setR(i, { ...r, message: e.target.value })} className={cn(input, "h-auto py-2.5 leading-normal")} maxLength={500} />
              </label>
              <p className="-mt-2 text-[12px] text-muted">
                Insert an answer with its question ID in braces, with an optional fallback for “not sure” answers:{" "}
                {form.questions.slice(0, 4).map((q) => <code key={q.id} className="mr-2">{`{${q.id}|…}`}</code>)}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Button text <span className="font-normal text-muted">(optional)</span>
                  <input value={r.ctaLabel} placeholder="e.g. Book a nursing consultation" onChange={(e) => setR(i, { ...r, ctaLabel: e.target.value })} className={input} maxLength={40} />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Button link
                  <input value={r.ctaHref} placeholder="/contact?service=… or https://…" onChange={(e) => setR(i, { ...r, ctaHref: e.target.value })} className={input} />
                </label>
              </div>
              {i !== last && (
                <button type="button" onClick={() => window.confirm(`Delete the result “${r.name}”?`) && setForm((f) => ({ ...f, results: f.results.filter((_, j) => j !== i) }))} className="self-end text-sm font-semibold text-error underline">
                  Delete result
                </button>
              )}
            </div>
          )}
        </div>
      ))}
      <Button variant="outline" onClick={add} disabled={form.results.length >= 30} className="self-start">Add result</Button>
    </div>
  );
}

/* ---------- Test ---------- */

function TestTab({ form }: { form: FormConfig }) {
  const [answers, setAnswers] = useState<Answers>({});
  const { shown } = useMemo(() => resolveForm(form, answers), [form, answers]);
  const valid = formSchema.safeParse(form).success;
  const result = valid ? resultFor(form, answers) : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Panel title="Answer as a visitor" description="Questions appear and disappear exactly as on the website.">
        <div className="flex flex-col gap-3">
          {shown.map((q, i) => (
            <label key={q.id} className="flex flex-col gap-1.5 text-sm font-semibold">
              {i + 1}. {q.text}
              <select value={answers[q.id] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} className={input}>
                <option value="">Choose…</option>
                {q.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </label>
          ))}
          <button type="button" onClick={() => setAnswers({})} className="self-start text-sm font-semibold text-primary underline">Clear answers</button>
        </div>
      </Panel>
      <Panel title="Result the visitor gets">
        {!result ? (
          <Notice tone="error">The form has errors. Fix them (Save draft lists them) to test.</Notice>
        ) : (
          <div className={cn("flex flex-col gap-2 rounded-[18px] border p-5", result.tone === "positive" ? "border-primary/30 bg-mint/50" : "border-gold/30 bg-cream/60")}>
            <span className="text-[12px] font-semibold tracking-[.06em] text-muted uppercase">Rule: {result.name}</span>
            <strong className="font-display text-xl text-heading">{result.title}</strong>
            <span className="text-sm whitespace-pre-line text-muted">{result.message}</span>
            {result.ctaLabel && <span className="mt-1 self-start rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white">{result.ctaLabel} → {result.ctaHref}</span>}
          </div>
        )}
        <p className="mt-3 text-[12px] text-muted">Steps the visitor sees: {shown.map((q) => q.label).join(" → ")} → Your details</p>
      </Panel>
    </div>
  );
}

/* ---------- Versions ---------- */

function VersionsTab({ versions, pending, onRestore }: { versions: Version[]; pending: boolean; onRestore: (id: number) => void }) {
  if (versions.length === 0) return <p className="text-sm text-muted">No saved versions yet. The website uses the built-in form until the first publish.</p>;
  const variant = { draft: "info", published: "mint", archived: "neutral" } as const;
  return (
    <ul className="flex flex-col divide-y divide-[#EEEAE0] rounded-2xl border border-[#E6E2D8] bg-white">
      {versions.map((v) => (
        <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
          <span>
            <strong className="text-heading">Version {v.id}</strong> <Badge variant={variant[v.status]} className="ml-1">{v.status === "published" ? "Live" : v.status}</Badge>
            <span className="block text-[13px] text-muted">
              {v.publishedAt ? `Published ${formatDateTime(v.publishedAt)}${v.publishedByName ? ` by ${v.publishedByName}` : ""}` : `Saved ${formatDateTime(v.updatedAt)}`}
              {v.note && ` · ${v.note}`}
            </span>
          </span>
          {v.status !== "draft" && (
            <button type="button" disabled={pending} onClick={() => onRestore(v.id)} className={cn(adminControl, "h-9 font-semibold")}>Copy into draft</button>
          )}
        </li>
      ))}
    </ul>
  );
}
