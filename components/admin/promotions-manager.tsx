"use client";

import { useState, useTransition } from "react";
import { deletePromotion, savePromotion, setPromotionEnabled, type PromoResult } from "@/app/admin/(console)/promotions/actions";
import { ImageField } from "@/components/admin/image-field";
import { adminControl, formatDateTime, Notice, Panel } from "@/components/admin/ui";
import { BannerBar, PopupCard } from "@/components/promotions/popup-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_BANNER_CONTENT,
  DEFAULT_POPUP_CONTENT,
  FREQUENCY_LABELS,
  PROMO_FREQUENCIES,
  type BannerContent,
  type PopupContent,
  type PromotionInput,
} from "@/lib/cms/schema";
import type { IeltsOverview } from "@/lib/ielts";
import { cn } from "@/lib/utils";

export type AdminPromotion = PromotionInput & { id: string; updatedAt: string };
type Draft = PromotionInput & { id: string | null };

const input = cn(adminControl, "w-full");

/* Sri Lanka is UTC+05:30 all year (no daylight saving), so conversions are simple. */
const toLocalInput = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 5.5 * 3600_000).toISOString().slice(0, 16) : "");
const fromLocalInput = (v: string) => (v ? new Date(`${v}:00+05:30`).toISOString() : null);

function status(p: { enabled: boolean; startsAt: string | null; endsAt: string | null }) {
  const now = Date.now();
  if (!p.enabled) return { label: "Off", variant: "neutral" as const };
  if (p.endsAt && Date.parse(p.endsAt) <= now) return { label: "Ended", variant: "neutral" as const };
  if (p.startsAt && Date.parse(p.startsAt) > now) return { label: "Scheduled", variant: "info" as const };
  return { label: "Live", variant: "mint" as const };
}

const newDraft = (kind: "popup" | "banner", fromDefault = false): Draft =>
  kind === "popup"
    ? { id: null, kind, name: fromDefault ? "IELTS popup" : "New popup", enabled: fromDefault, startsAt: null, endsAt: null, pages: "home", frequency: "once_per_day", content: structuredClone(DEFAULT_POPUP_CONTENT) }
    : { id: null, kind, name: "New announcement", enabled: false, startsAt: null, endsAt: null, pages: "all", frequency: "once_per_day", content: { ...DEFAULT_BANNER_CONTENT, text: "Our office is closed on …" } };

/** `managed`: staff have taken over promotions, so an empty list means no popup (not the built-in one). */
export function PromotionsManager({ items, ielts, managed }: { items: AdminPromotion[]; ielts: IeltsOverview; managed: boolean }) {
  const [editing, setEditing] = useState<Draft | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (editing) {
    return (
      <Editor
        draft={editing}
        ielts={ielts}
        onDone={(msg) => {
          setEditing(null);
          setMessage(msg);
        }}
      />
    );
  }

  const act = (fn: () => Promise<PromoResult>, msg: string) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) setMessage(msg);
      else setError(r.error);
    });

  const livePopups = items.filter((p) => p.kind === "popup" && status(p).label === "Live");

  return (
    <div className="flex flex-col gap-4">
      {message && <Notice tone="success">{message}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      {items.length === 0 && (
        <Notice tone="info">
          {managed ? (
            <>There are no promotions, so the website shows <strong>no popup or banner</strong>. Create one below, or start again from the built-in IELTS popup.</>
          ) : (
            <>The website is showing the <strong>built-in IELTS popup</strong> (home page, once a day). Start from it to take control. Once you save your first promotion, the website only shows what you manage here, even if you later delete them all.</>
          )}
          <div className="mt-3"><Button size="sm" onClick={() => setEditing(newDraft("popup", true))}>{managed ? "Start from the built-in IELTS popup" : "Start from the current popup"}</Button></div>
        </Notice>
      )}
      {livePopups.length > 1 && <Notice tone="warning">{livePopups.length} popups are live. Visitors see only the oldest one on each page; turn the others off or schedule them.</Notice>}

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setEditing(newDraft("popup"))}>New popup</Button>
        <Button variant="outline" onClick={() => setEditing(newDraft("banner"))}>New top banner</Button>
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((p) => {
          const s = status(p);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E6E2D8] bg-white p-4">
              <Badge variant={p.kind === "popup" ? "featured" : "cream"}>{p.kind === "popup" ? "Popup" : "Top banner"}</Badge>
              <span className="min-w-0 flex-1">
                <strong className="block text-heading">{p.name}</strong>
                <span className="text-[13px] text-muted">
                  {p.pages === "home" ? "Home page" : "All pages"}
                  {p.kind === "popup" && ` · ${FREQUENCY_LABELS[p.frequency]}`}
                  {p.startsAt && ` · from ${formatDateTime(p.startsAt)}`}
                  {p.endsAt && ` · until ${formatDateTime(p.endsAt)}`}
                </span>
              </span>
              <Badge variant={s.variant}>{s.label}</Badge>
              <Button variant="outline" size="sm" disabled={pending} onClick={() => act(() => setPromotionEnabled(p.id, !p.enabled), p.enabled ? `“${p.name}” is off.` : `“${p.name}” is on.`)}>
                {p.enabled ? "Turn off" : "Turn on"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setEditing({ ...p })}>Edit</Button>
              <button type="button" disabled={pending} onClick={() => window.confirm(`Delete “${p.name}”?`) && act(() => deletePromotion(p.id), `“${p.name}” deleted.`)} className="text-sm font-semibold text-error underline">
                Delete
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Editor ---------- */

function Editor({ draft, ielts, onDone }: { draft: Draft; ielts: IeltsOverview; onDone: (msg: string) => void }) {
  const [d, setD] = useState<Draft>(draft);
  const [result, setResult] = useState<PromoResult | null>(null);
  const [pending, start] = useTransition();
  const err = (k: string) => (result && !result.ok ? result.fieldErrors?.[k] : undefined);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const save = () =>
    start(async () => {
      const { id, ...input } = d;
      const r = await savePromotion(id, input as PromotionInput);
      setResult(r);
      if (r.ok) onDone(`“${d.name}” saved. ${d.enabled ? "The website is updated." : "It's off: turn it on when you're ready."}`);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onDone("")} className="text-sm font-semibold text-primary underline">← All promotions</button>
      </div>
      {result && !result.ok && <Notice tone="error">{result.error}</Notice>}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-5">
          <Panel title={d.kind === "popup" ? "Popup settings" : "Top banner settings"}>
            <div className="flex flex-col gap-4">
              <Text label="Name (staff only)" value={d.name} onChange={(v) => set("name", v)} error={err("name")} />
              <label className="flex items-start gap-2.5 rounded-xl border border-[#EEEAE0] p-3 text-sm">
                <input type="checkbox" checked={d.enabled} onChange={(e) => set("enabled", e.target.checked)} className="mt-0.5 size-5 accent-primary" />
                <span><strong className="block text-heading">On</strong><span className="text-muted">When on, it shows during the dates below (or always, if none are set).</span></span>
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Text label="Start (Sri Lanka time)" type="datetime-local" value={toLocalInput(d.startsAt)} onChange={(v) => set("startsAt", fromLocalInput(v))} hint="Empty = straight away" />
                <Text label="End (Sri Lanka time)" type="datetime-local" value={toLocalInput(d.endsAt)} onChange={(v) => set("endsAt", fromLocalInput(v))} error={err("endsAt")} hint="Empty = no end" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select label="Where" value={d.pages} onChange={(v) => set("pages", v as Draft["pages"])} options={[["home", "Home page only"], ["all", "Every page"]]} />
                {d.kind === "popup" && (
                  <Select label="How often a visitor sees it" value={d.frequency} onChange={(v) => set("frequency", v as Draft["frequency"])} options={PROMO_FREQUENCIES.map((f) => [f, FREQUENCY_LABELS[f]])} />
                )}
              </div>
              {d.kind === "popup" && <p className="-mt-2 text-[12px] text-muted">Editing a popup shows it again to everyone, even if they've already seen it.</p>}
            </div>
          </Panel>

          {d.kind === "popup" ? (
            <PopupFields content={d.content as PopupContent} onChange={(c) => set("content", c)} err={err} />
          ) : (
            <BannerFields content={d.content as BannerContent} onChange={(c) => set("content", c)} err={err} />
          )}

          <div className="flex flex-wrap gap-2">
            <Button onClick={save} disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
            <Button variant="outline" onClick={() => onDone("")}>Cancel</Button>
          </div>
        </div>

        <div className="xl:sticky xl:top-6 xl:self-start">
          <Panel title="Preview" description="How it looks on a computer. On phones the picture panel is hidden.">
            {d.kind === "popup" ? (
              <div className="overflow-hidden rounded-2xl border border-[#E6E2D8] shadow-[0_20px_40px_-25px_rgb(0_0_0/0.4)]">
                <PopupCard content={d.content as PopupContent} ielts={ielts} headingId="preview-popup-h" />
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#E6E2D8]">
                <BannerBar {...(d.content as BannerContent)} />
                <div className="bg-white px-4 py-6 text-center text-[13px] text-muted">(website header and page below)</div>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function PopupFields({ content: c, onChange, err }: { content: PopupContent; onChange: (c: PopupContent) => void; err: (k: string) => string | undefined }) {
  const set = <K extends keyof PopupContent>(k: K, v: PopupContent[K]) => onChange({ ...c, [k]: v });
  return (
    <>
      <Panel title="Text">
        <div className="flex flex-col gap-4">
          <Text label="Small heading" value={c.eyebrow} onChange={(v) => set("eyebrow", v)} placeholder="e.g. New Batch Registration" max={40} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Text label="Heading" value={c.title} onChange={(v) => set("title", v)} error={err("content.title")} max={60} />
            <Text label="Heading, second line (green)" value={c.titleAccent} onChange={(v) => set("titleAccent", v)} max={40} />
          </div>
          <Area label="Text" value={c.text} onChange={(v) => set("text", v)} max={300} />
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" checked={c.showIeltsBatch} onChange={(e) => set("showIeltsBatch", e.target.checked)} className="size-5 accent-primary" />
            Show the next IELTS batch and seats left (from Admin → IELTS batches)
          </label>
          <div>
            <span className="text-sm font-semibold">Points (up to 4)</span>
            <div className="mt-2 flex flex-col gap-2">
              {c.bullets.map((b, i) => (
                <div key={i} className="flex flex-wrap gap-2">
                  <input aria-label={`Point ${i + 1}`} value={b.title} maxLength={40} placeholder="Point" onChange={(e) => set("bullets", c.bullets.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className={cn(adminControl, "min-w-0 flex-[1_1_160px]")} />
                  <input aria-label={`Point ${i + 1} detail`} value={b.desc} maxLength={60} placeholder="Short detail (optional)" onChange={(e) => set("bullets", c.bullets.map((x, j) => (j === i ? { ...x, desc: e.target.value } : x)))} className={cn(adminControl, "min-w-0 flex-[2_1_200px]")} />
                  <button type="button" onClick={() => set("bullets", c.bullets.filter((_, j) => j !== i))} className="text-[13px] font-semibold text-error underline">Remove</button>
                </div>
              ))}
              {c.bullets.length < 4 && <button type="button" onClick={() => set("bullets", [...c.bullets, { title: "", desc: "" }])} className="self-start text-sm font-semibold text-primary underline">Add a point</button>}
              {err("content.bullets") && <span className="text-[13px] text-error">{err("content.bullets")}</span>}
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Phone and button">
        <div className="flex flex-col gap-4">
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" checked={c.showPhone} onChange={(e) => set("showPhone", e.target.checked)} className="size-5 accent-primary" />
            Show the office phone number (from Site settings)
          </label>
          {c.showPhone && <Text label="Label above the phone number" value={c.phoneLabel} onChange={(v) => set("phoneLabel", v)} max={40} />}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Text label="Button text" value={c.ctaLabel} onChange={(v) => set("ctaLabel", v)} max={30} hint="Empty = no button" />
            <Text label="Button link" value={c.ctaHref} onChange={(v) => set("ctaHref", v)} error={err("content.ctaHref")} placeholder="/contact?service=IELTS%20Preparation" />
          </div>
        </div>
      </Panel>

      <Panel title="Picture panel" description="The left side of the popup on computers and tablets.">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {([["default", "Graduate photo"], ["custom", "Upload a picture"], ["none", "Green brand panel"]] as const).map(([v, l]) => (
              <label key={v} className={cn("flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm", c.imageMode === v ? "border-primary bg-mint font-semibold" : "border-[#DAD5C8] bg-white")}>
                <input type="radio" name="imageMode" checked={c.imageMode === v} onChange={() => set("imageMode", v)} className="accent-primary" />
                {l}
              </label>
            ))}
          </div>
          {c.imageMode === "custom" && (
            <ImageField label="Picture" value={c.image} onChange={(img) => set("image", img)} aspect="aspect-[4/5]" hint="A portrait photo works best (faces near the top, text sits over the bottom)." altRequired={false} />
          )}
          {err("content.image") && <span className="text-[13px] text-error">{err("content.image")}</span>}
          <Text label="Small heading" value={c.panelEyebrow} onChange={(v) => set("panelEyebrow", v)} max={40} />
          <Text label="Heading" value={c.panelTitle} onChange={(v) => set("panelTitle", v)} max={60} />
          <Area label="Text" value={c.panelText} onChange={(v) => set("panelText", v)} max={140} />
        </div>
      </Panel>
    </>
  );
}

function BannerFields({ content: c, onChange, err }: { content: BannerContent; onChange: (c: BannerContent) => void; err: (k: string) => string | undefined }) {
  const set = <K extends keyof BannerContent>(k: K, v: BannerContent[K]) => onChange({ ...c, [k]: v });
  return (
    <Panel title="Banner text" description="One short line across the top of the page. Visitors can close it.">
      <div className="flex flex-col gap-4">
        <Text label="Message" value={c.text} onChange={(v) => set("text", v)} error={err("content.text")} max={140} placeholder="e.g. Our office is closed on 25 December. WhatsApp us any time." />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Text label="Link text (optional)" value={c.linkLabel} onChange={(v) => set("linkLabel", v)} max={30} />
          <Text label="Link" value={c.linkHref} onChange={(v) => set("linkHref", v)} error={err("content.linkHref")} placeholder="/contact" />
        </div>
        <Select label="Colour" value={c.tone} onChange={(v) => set("tone", v as BannerContent["tone"])} options={[["deep", "Dark green"], ["gold", "Gold"]]} />
      </div>
    </Panel>
  );
}

/* ---------- Small form fields ---------- */

function Text({ label, value, onChange, error, hint, type = "text", placeholder, max }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; type?: string; placeholder?: string; max?: number }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <input type={type} value={value} placeholder={placeholder} maxLength={max} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} className={cn(input, error && "border-error bg-error-bg")} />
      {hint && !error && <span className="text-[12px] font-normal text-muted">{hint}</span>}
      {error && <span className="text-[13px] font-normal text-error">{error}</span>}
    </label>
  );
}

function Area({ label, value, onChange, max }: { label: string; value: string; onChange: (v: string) => void; max?: number }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <textarea value={value} rows={3} maxLength={max} onChange={(e) => onChange(e.target.value)} className={cn(input, "h-auto py-2.5 leading-normal")} />
    </label>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[] }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={input}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
