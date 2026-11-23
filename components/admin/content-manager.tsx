"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  deleteItem,
  importBuiltInFaqs,
  moveItem,
  saveFaq,
  saveTeamMember,
  saveTestimonial,
  setVisible,
  type ContentResult,
} from "@/app/admin/(console)/content/actions";
import { ImageField } from "@/components/admin/image-field";
import { adminControl, Notice } from "@/components/admin/ui";
import { CloseIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { mediaUrl, type FaqInput, type ImageRef, type TeamMemberInput, type TestimonialInput } from "@/lib/cms/schema";
import { cn } from "@/lib/utils";

type Testimonial = TestimonialInput & { id: string; sortOrder: number; destination: string; visa: string; photo: ImageRef | null };
type Member = TeamMemberInput & { id: string; sortOrder: number; photo: ImageRef | null };
type Faq = FaqInput & { id: string; sortOrder: number };
type Kind = "testimonial" | "team" | "faq";

const input = cn(adminControl, "w-full");

export function ContentManager({ tab, testimonials, team, faqs, builtInFaqCount, faqsManaged }: { tab: "testimonials" | "team" | "faqs"; testimonials: Testimonial[]; team: Member[]; faqs: Faq[]; builtInFaqCount: number; faqsManaged: boolean }) {
  const [message, setMessage] = useState<ContentResult & { text?: string } | null>(null);
  const [pending, start] = useTransition();

  const act = (fn: () => Promise<ContentResult>, text?: string) =>
    start(async () => {
      const r = await fn();
      setMessage({ ...r, text });
    });

  const tabs = [
    ["testimonials", `Testimonials (${testimonials.length})`],
    ["team", `Team (${team.length})`],
    ["faqs", `FAQs (${faqs.length || (faqsManaged ? 0 : builtInFaqCount)})`],
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Content type" className="flex w-fit flex-wrap rounded-[10px] bg-[#EDEAE2] p-[3px]">
        {tabs.map(([id, label]) => (
          <Link key={id} href={`/admin/content?tab=${id}`} aria-current={tab === id ? "page" : undefined} onClick={() => setMessage(null)}
            className={cn("rounded-[8px] px-3.5 py-2 text-[13px] font-semibold no-underline", tab === id ? "bg-white text-heading shadow-sm" : "text-muted hover:text-heading")}>
            {label}
          </Link>
        ))}
      </nav>

      {message && (message.ok ? message.text && <Notice tone="success">{message.text}</Notice> : <Notice tone="error">{message.error}</Notice>)}

      {tab === "testimonials" && (
        <ListSection
          kind="testimonial"
          intro="Shown on the home page (Success stories). Use the person's own words, with their written permission. The section stays hidden until at least one is published."
          addLabel="Add testimonial"
          items={testimonials}
          pending={pending}
          act={act}
          isVisible={(t) => t.published}
          title={(t) => t.name}
          subtitle={(t) => `“${t.quote.slice(0, 90)}${t.quote.length > 90 ? "…" : ""}”`}
          photo={(t) => t.photo}
          badges={(t) => (!t.permission ? [["No permission yet", "error"]] : [])}
          Form={TestimonialForm}
          onSaved={(text) => setMessage({ ok: true, text })}
        />
      )}
      {tab === "team" && (
        <ListSection
          kind="team"
          intro="Shown on the About page (Meet the team). The section stays hidden until someone is added. Portrait photos (4:5) look best."
          addLabel="Add team member"
          items={team}
          pending={pending}
          act={act}
          isVisible={(m) => m.visible}
          title={(m) => m.name}
          subtitle={(m) => m.role}
          photo={(m) => m.photo}
          badges={() => []}
          Form={TeamForm}
          onSaved={(text) => setMessage({ ok: true, text })}
        />
      )}
      {tab === "faqs" && (
        <>
          {faqs.length === 0 && (
            <Notice tone="info">
              {faqsManaged ? (
                <>There are no FAQs, so the FAQ section is <strong>hidden</strong> on the home page. Add one below, or copy the {builtInFaqCount} built-in FAQs back in to start from them.</>
              ) : (
                <>The home page is showing the <strong>{builtInFaqCount} built-in FAQs</strong>. Copy them here to edit them. (As soon as you add your first FAQ, only the ones listed here are shown, even if you later delete them all.)</>
              )}
              <div className="mt-3"><Button size="sm" disabled={pending} onClick={() => act(() => importBuiltInFaqs(), "The built-in FAQs are now editable below.")}>Copy the built-in FAQs here</Button></div>
            </Notice>
          )}
          <ListSection
            kind="faq"
            intro="Questions and answers on the home page. The service pages have their own FAQs."
            addLabel="Add FAQ"
            items={faqs}
            pending={pending}
            act={act}
            isVisible={(f) => f.visible}
            title={(f) => f.question}
            subtitle={(f) => f.answer.slice(0, 110) + (f.answer.length > 110 ? "…" : "")}
            photo={() => null}
            badges={() => []}
            Form={FaqForm}
            onSaved={(text) => setMessage({ ok: true, text })}
          />
        </>
      )}
    </div>
  );
}

/* ---------- Generic list ---------- */

type FormProps<T> = { item: T | null; onClose: () => void; onSaved: (text: string) => void };

function ListSection<T extends { id: string }>({ kind, intro, addLabel, items, pending, act, isVisible, title, subtitle, photo, badges, Form, onSaved }: {
  kind: Kind;
  intro: string;
  addLabel: string;
  items: T[];
  pending: boolean;
  act: (fn: () => Promise<ContentResult>, text?: string) => void;
  isVisible: (t: T) => boolean;
  title: (t: T) => string;
  subtitle: (t: T) => string;
  photo: (t: T) => ImageRef | null;
  badges: (t: T) => (readonly [string, "error" | "cream"])[];
  Form: (p: FormProps<T>) => React.ReactNode;
  onSaved: (text: string) => void;
}) {
  const [editing, setEditing] = useState<T | "new" | null>(null);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[680px] text-sm text-muted">{intro}</p>
        <Button onClick={() => setEditing("new")}>{addLabel}</Button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#DAD5C8] bg-white px-5 py-10 text-center text-sm text-muted">Nothing here yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((it, i) => {
            const img = photo(it);
            const shown = isVisible(it);
            return (
              <li key={it.id} className={cn("flex flex-wrap items-center gap-3 rounded-2xl border border-[#E6E2D8] bg-white p-3.5", !shown && "opacity-75")}>
                <div className="flex flex-col">
                  <button type="button" aria-label="Move up" disabled={pending || i === 0} onClick={() => act(() => moveItem(kind, it.id, -1))} className="px-2 text-sm disabled:opacity-25">↑</button>
                  <button type="button" aria-label="Move down" disabled={pending || i === items.length - 1} onClick={() => act(() => moveItem(kind, it.id, 1))} className="px-2 text-sm disabled:opacity-25">↓</button>
                </div>
                {kind !== "faq" && (
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-mint">
                    {img ? <Image src={mediaUrl(img.id)} alt="" fill sizes="48px" className="object-cover" /> : <span className="flex size-full items-center justify-center font-display font-bold text-primary">{title(it).trim()[0]?.toUpperCase()}</span>}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <strong className="block truncate text-heading">{title(it)}</strong>
                  <span className="block truncate text-[13px] text-muted">{subtitle(it)}</span>
                </span>
                {badges(it).map(([label, variant]) => <Badge key={label} variant={variant}>{label}</Badge>)}
                <Badge variant={shown ? "mint" : "neutral"}>{shown ? (kind === "testimonial" ? "Published" : "Shown") : "Hidden"}</Badge>
                <Button variant="outline" size="sm" disabled={pending} onClick={() => act(() => setVisible(kind, it.id, !shown))}>{shown ? "Hide" : kind === "testimonial" ? "Publish" : "Show"}</Button>
                <Button variant="outline" size="sm" onClick={() => setEditing(it)}>Edit</Button>
                <button type="button" disabled={pending} onClick={() => window.confirm(`Delete “${title(it)}”? This can't be undone.`) && act(() => deleteItem(kind, it.id), "Deleted.")} className="text-sm font-semibold text-error underline">Delete</button>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <Form item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(text) => { setEditing(null); onSaved(text); }} />}
    </>
  );
}

/* ---------- Dialog + fields ---------- */

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog ref={ref} aria-labelledby="cm-h" onClose={onClose} onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto w-[min(600px,calc(100%-32px))] rounded-2xl border border-[#E6E2D8] bg-white p-0 text-ink shadow-[0_40px_80px_-30px_rgb(0_0_0/0.45)] backdrop:bg-ink/40">
      <div className="flex max-h-[calc(100dvh-48px)] flex-col gap-4 overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id="cm-h" className="font-display text-[22px] text-heading">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#DAD5C8]"><CloseIcon size={18} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function useSave<T>(save: (v: T) => Promise<ContentResult>, onSaved: (t: string) => void, text: string) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ContentResult | null>(null);
  const submit = (v: T) =>
    start(async () => {
      const r = await save(v);
      setResult(r);
      if (r.ok) onSaved(text);
    });
  const err = (k: string) => (result && !result.ok ? result.fieldErrors?.[k] : undefined);
  return { pending, result, submit, err };
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      {children}
      {hint && !error && <span className="text-[12px] font-normal text-muted">{hint}</span>}
      {error && <span className="text-[13px] font-normal text-error">{error}</span>}
    </label>
  );
}

function Check({ checked, onChange, title, text }: { checked: boolean; onChange: (v: boolean) => void; title: string; text: string }) {
  return (
    <label className="flex items-start gap-2.5 rounded-xl border border-[#EEEAE0] p-3 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 accent-primary" />
      <span><strong className="block text-heading">{title}</strong><span className="text-muted">{text}</span></span>
    </label>
  );
}

function TestimonialForm({ item, onClose, onSaved }: FormProps<Testimonial>) {
  const [v, setV] = useState<TestimonialInput>(item ?? { quote: "", name: "", destination: "", visa: "", photo: null, permission: false, published: false });
  const { pending, result, submit, err } = useSave((x: TestimonialInput) => saveTestimonial(item?.id ?? null, x), onSaved, item ? "Testimonial saved." : "Testimonial added.");
  const set = <K extends keyof TestimonialInput>(k: K, val: TestimonialInput[K]) => setV((x) => ({ ...x, [k]: val }));
  return (
    <Dialog title={item ? "Edit testimonial" : "Add testimonial"} onClose={onClose}>
      {result && !result.ok && <Notice tone="error">{result.error}</Notice>}
      <Field label="Their words" error={err("quote")} hint="2–3 sentences, in their own words.">
        <textarea value={v.quote} rows={4} maxLength={500} onChange={(e) => set("quote", e.target.value)} className={cn(input, "h-auto py-2.5 leading-normal")} />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Name" error={err("name")} hint="Or first name + initial"><input value={v.name} maxLength={60} onChange={(e) => set("name", e.target.value)} className={input} /></Field>
        <Field label="Destination"><input value={v.destination} maxLength={40} placeholder="e.g. Japan" onChange={(e) => set("destination", e.target.value)} className={input} /></Field>
        <Field label="Visa"><input value={v.visa} maxLength={40} placeholder="e.g. Student Visa" onChange={(e) => set("visa", e.target.value)} className={input} /></Field>
      </div>
      <ImageField label="Photo (optional)" value={v.photo} onChange={(p) => set("photo", p)} altRequired={false} hint="Only with their permission. Without a photo, their initial is shown." />
      <Check checked={v.permission} onChange={(c) => set("permission", c)} title="Written permission received" text="They agreed in writing (WhatsApp or email is fine) to their words, name and photo appearing on the website." />
      {err("permission") && <span className="-mt-2 text-[13px] text-error">{err("permission")}</span>}
      <Check checked={v.published} onChange={(c) => set("published", c)} title="Published" text="Shown on the home page." />
      <Button className="self-start" disabled={pending} onClick={() => submit(v)}>{pending ? "Saving…" : "Save"}</Button>
    </Dialog>
  );
}

function TeamForm({ item, onClose, onSaved }: FormProps<Member>) {
  const [v, setV] = useState<TeamMemberInput>(item ?? { name: "", role: "", bio: "", photo: null, visible: true });
  const { pending, result, submit, err } = useSave((x: TeamMemberInput) => saveTeamMember(item?.id ?? null, x), onSaved, item ? "Team member saved." : "Team member added.");
  const set = <K extends keyof TeamMemberInput>(k: K, val: TeamMemberInput[K]) => setV((x) => ({ ...x, [k]: val }));
  return (
    <Dialog title={item ? "Edit team member" : "Add team member"} onClose={onClose}>
      {result && !result.ok && <Notice tone="error">{result.error}</Notice>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Name" error={err("name")}><input value={v.name} maxLength={60} onChange={(e) => set("name", e.target.value)} className={input} /></Field>
        <Field label="Role" error={err("role")}><input value={v.role} maxLength={60} placeholder="e.g. Senior Visa Consultant" onChange={(e) => set("role", e.target.value)} className={input} /></Field>
      </div>
      <Field label="Short bio (optional)" error={err("bio")}>
        <textarea value={v.bio} rows={3} maxLength={240} onChange={(e) => set("bio", e.target.value)} className={cn(input, "h-auto py-2.5 leading-normal")} />
      </Field>
      <ImageField label="Photo" value={v.photo} onChange={(p) => set("photo", p)} aspect="aspect-[4/5]" altRequired={false} hint="Portrait (4:5), face near the top. Without a photo, their initial is shown." />
      <Check checked={v.visible} onChange={(c) => set("visible", c)} title="Shown on the About page" text="Untick to hide without deleting." />
      <Button className="self-start" disabled={pending} onClick={() => submit(v)}>{pending ? "Saving…" : "Save"}</Button>
    </Dialog>
  );
}

function FaqForm({ item, onClose, onSaved }: FormProps<Faq>) {
  const [v, setV] = useState<FaqInput>(item ?? { question: "", answer: "", visible: true });
  const { pending, result, submit, err } = useSave((x: FaqInput) => saveFaq(item?.id ?? null, x), onSaved, item ? "FAQ saved." : "FAQ added.");
  const set = <K extends keyof FaqInput>(k: K, val: FaqInput[K]) => setV((x) => ({ ...x, [k]: val }));
  return (
    <Dialog title={item ? "Edit FAQ" : "Add FAQ"} onClose={onClose}>
      {result && !result.ok && <Notice tone="error">{result.error}</Notice>}
      <Field label="Question" error={err("question")}><input value={v.question} maxLength={160} onChange={(e) => set("question", e.target.value)} className={input} /></Field>
      <Field label="Answer" error={err("answer")} hint="Plain, friendly sentences. Under 800 characters.">
        <textarea value={v.answer} rows={5} maxLength={800} onChange={(e) => set("answer", e.target.value)} className={cn(input, "h-auto py-2.5 leading-normal")} />
      </Field>
      <Check checked={v.visible} onChange={(c) => set("visible", c)} title="Shown on the home page" text="Untick to hide without deleting." />
      <Button className="self-start" disabled={pending} onClick={() => submit(v)}>{pending ? "Saving…" : "Save"}</Button>
    </Dialog>
  );
}
