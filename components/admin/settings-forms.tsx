"use client";

import { useState, useTransition } from "react";
import { addClosure, deleteClosure, saveSettings, type SettingsResult } from "@/app/admin/(console)/settings/actions";
import { Button } from "@/components/ui/button";
import { adminControl, Notice, Panel } from "@/components/admin/ui";
import { formatDateRange, todayInColombo } from "@/lib/ielts";
import { DAY_LABELS, DAYS, formatHours, type SettingsKey, type SiteSettings } from "@/lib/settings/schema";
import { cn } from "@/lib/utils";

type Closure = { id: string; startsOn: string; endsOn: string; message: string };

const SECTIONS = [
  { id: "contact", label: "Contact & social" },
  { id: "hours", label: "Opening hours & closures" },
  { id: "figures", label: "Key figures" },
  { id: "eligibility", label: "Eligibility check" },
  { id: "notifications", label: "Notifications" },
] as const;

/** Shared save handling: pending state, result message, field errors. */
function useSave<K extends SettingsKey>(key: K) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<SettingsResult | null>(null);
  const save = (value: SiteSettings[K], onSuccess?: () => void) =>
    start(async () => {
      setResult(null);
      const r = await saveSettings(key, value);
      setResult(r);
      if (r.ok) onSuccess?.();
    });
  const fieldError = (path: string) => (result && !result.ok ? result.fieldErrors?.[path] : undefined);
  return { pending, result, save, fieldError };
}

function SaveBar({ pending, result, dirty }: { pending: boolean; result: SettingsResult | null; dirty: boolean }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#EEEAE0] pt-4">
      <Button type="submit" disabled={pending || !dirty}>{pending ? "Saving…" : "Save changes"}</Button>
      {result?.ok && !dirty && <span role="status" className="text-sm font-semibold text-primary">Saved. The website is updated.</span>}
      {result && !result.ok && <span role="alert" className="text-sm font-semibold text-error">{result.error}</span>}
      {dirty && !pending && <span className="text-[13px] text-muted">Unsaved changes</span>}
    </div>
  );
}

function TextField({ label, id, value, onChange, error, hint, type = "text", ...rest }: {
  label: string; id: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; type?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} className={cn(adminControl, "w-full", error && "border-error bg-error-bg")} {...rest} />
      {hint && !error && <span id={`${id}-h`} className="text-[12px] text-muted">{hint}</span>}
      {error && <span id={`${id}-e`} className="text-[13px] text-error">{error}</span>}
    </div>
  );
}

export function SettingsForms({ settings, closures, canEditNotifications }: { settings: SiteSettings; closures: Closure[]; canEditNotifications: boolean }) {
  const sections = SECTIONS.filter((s) => s.id !== "notifications" || canEditNotifications);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Settings sections" className="lg:sticky lg:top-6 lg:self-start">
        <ul className="flex flex-wrap gap-1.5 lg:flex-col">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="block rounded-[10px] px-3 py-2 text-sm font-semibold text-heading no-underline hover:bg-white">{s.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex min-w-0 flex-col gap-5">
        <ContactForm initial={settings.contact} />
        <HoursForm initial={settings.hours} />
        <ClosuresPanel closures={closures} />
        <FiguresForm initial={settings.figures} />
        <EligibilityForm initial={settings.eligibility} />
        {canEditNotifications && <NotificationsForm initial={settings.notifications} />}
      </div>
    </div>
  );
}

/* ---------- Contact ---------- */

function ContactForm({ initial }: { initial: SiteSettings["contact"] }) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const { pending, result, save, fieldError } = useSave("contact");
  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({ ...s, [k]: val }));
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);

  return (
    <Panel id="contact" title="Contact & social" description="Shown in the header, footer, contact page, emails and Google search results.">
      <form onSubmit={(e) => { e.preventDefault(); save(v, () => setSaved(v)); }} noValidate>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField id="s-phone" label="Office phone" value={v.officePhone} onChange={set("officePhone")} error={fieldError("officePhone")} hint="Used for the Call buttons" />
          <TextField id="s-wa" label="WhatsApp number" value={v.whatsapp} onChange={set("whatsapp")} error={fieldError("whatsapp")} hint="Used for every WhatsApp button" />
          <TextField id="s-email" label="Public email" type="email" value={v.email} onChange={set("email")} error={fieldError("email")} />
          <TextField id="s-addr" label="Office address" value={v.address} onChange={set("address")} error={fieldError("address")} />
          <TextField id="s-maps" label="Google Maps link" value={v.mapsUrl} onChange={set("mapsUrl")} error={fieldError("mapsUrl")} hint="Google Maps → Share → Copy link" />
          <TextField id="s-embed" label="Map embed link" value={v.mapEmbedUrl} onChange={set("mapEmbedUrl")} error={fieldError("mapEmbedUrl")} hint="Google Maps → Share → Embed a map → the src=&quot;…&quot; part" />
          <TextField id="s-fb" label="Facebook page" value={v.facebookUrl} onChange={set("facebookUrl")} error={fieldError("facebookUrl")} placeholder="Leave empty to hide" />
          <TextField id="s-ig" label="Instagram" value={v.instagramUrl} onChange={set("instagramUrl")} error={fieldError("instagramUrl")} placeholder="Leave empty to hide" />
          <TextField id="s-tt" label="TikTok" value={v.tiktokUrl} onChange={set("tiktokUrl")} error={fieldError("tiktokUrl")} placeholder="Leave empty to hide" />
        </div>
        <SaveBar pending={pending} result={result} dirty={dirty} />
      </form>
    </Panel>
  );
}

/* ---------- Hours ---------- */

function HoursForm({ initial }: { initial: SiteSettings["hours"] }) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const { pending, result, save, fieldError } = useSave("hours");
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const setDay = (d: (typeof DAYS)[number], patch: Partial<SiteSettings["hours"]["days"]["mon"]>) =>
    setV((s) => ({ ...s, days: { ...s.days, [d]: { ...s.days[d], ...patch } } }));

  return (
    <Panel id="hours" title="Opening hours" description="Shown on the contact page, footer, confirmation emails and Google.">
      <form onSubmit={(e) => { e.preventDefault(); save(v, () => setSaved(v)); }} noValidate>
        <ul className="flex flex-col divide-y divide-[#EEEAE0]">
          {DAYS.map((d) => {
            const day = v.days[d];
            const err = fieldError(`days.${d}.to`);
            return (
              <li key={d} className="flex flex-wrap items-center gap-3 py-2.5">
                <label className="flex w-36 items-center gap-2.5 text-sm font-semibold">
                  <input type="checkbox" checked={day.open} onChange={(e) => setDay(d, { open: e.target.checked })} className="size-5 accent-primary" />
                  {DAY_LABELS[d].long}
                </label>
                {day.open ? (
                  <span className="flex items-center gap-2 text-sm">
                    <input type="time" aria-label={`${DAY_LABELS[d].long} opens`} value={day.from} onChange={(e) => setDay(d, { from: e.target.value })} className={adminControl} />
                    to
                    <input type="time" aria-label={`${DAY_LABELS[d].long} closes`} value={day.to} onChange={(e) => setDay(d, { to: e.target.value })} className={cn(adminControl, err && "border-error")} />
                    {err && <span className="text-[13px] text-error">{err}</span>}
                  </span>
                ) : (
                  <span className="text-sm text-muted">Closed</span>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField id="s-note" label="Note under the hours" value={v.note} onChange={(note) => setV((s) => ({ ...s, note }))} error={fieldError("note")} placeholder="e.g. Closed Sundays & public holidays" />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Shown on the website as</span>
            <span className="rounded-[10px] bg-[#F6F5F1] px-3 py-2.5 text-sm text-heading">{formatHours(v)}</span>
          </div>
        </div>
        <SaveBar pending={pending} result={result} dirty={dirty} />
      </form>
    </Panel>
  );
}

/* ---------- Closures ---------- */

function ClosuresPanel({ closures }: { closures: Closure[] }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<SettingsResult | null>(null);
  const today = todayInColombo();
  const [form, setForm] = useState({ startsOn: today, endsOn: today, message: "" });
  const err = (k: string) => (result && !result.ok ? result.fieldErrors?.[k] : undefined);

  return (
    <Panel title="Closures" description="Poya days, holidays and other days the office is closed. Shown on the contact page (3 weeks ahead) and in the footer (1 week ahead), and sent to Google.">
      {closures.length === 0 ? (
        <p className="text-sm text-muted">No upcoming closures.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-[#EEEAE0] rounded-xl border border-[#EEEAE0]">
          {closures.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
              <span><strong className="text-heading">{formatDateRange(c.startsOn, c.endsOn)}</strong> · {c.message}</span>
              <button type="button" disabled={pending} onClick={() => start(async () => setResult(await deleteClosure(c.id)))} className="text-sm font-semibold text-error underline">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto]"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await addClosure(form);
            setResult(r);
            if (r.ok) setForm({ startsOn: today, endsOn: today, message: "" });
          });
        }}
      >
        <TextField id="c-from" label="First day" type="date" min={today} value={form.startsOn}
          onChange={(startsOn) => setForm((f) => ({ ...f, startsOn, endsOn: f.endsOn < startsOn ? startsOn : f.endsOn }))} error={err("startsOn")} />
        <TextField id="c-to" label="Last day" type="date" min={form.startsOn} value={form.endsOn} onChange={(endsOn) => setForm((f) => ({ ...f, endsOn }))} error={err("endsOn")} />
        <TextField id="c-msg" label="Reason" value={form.message} onChange={(message) => setForm((f) => ({ ...f, message }))} error={err("message")} placeholder="e.g. Vesak Poya" maxLength={80} />
        <Button type="submit" variant="outline" disabled={pending}>Add closure</Button>
      </form>
      {result && !result.ok && !result.fieldErrors && <Notice tone="error" className="mt-3">{result.error}</Notice>}
    </Panel>
  );
}

/* ---------- Figures ---------- */

function FiguresForm({ initial }: { initial: SiteSettings["figures"] }) {
  const [v, setV] = useState({ heritageYears: String(initial.heritageYears) });
  const [saved, setSaved] = useState(v);
  const { pending, result, save, fieldError } = useSave("figures");
  const dirty = v.heritageYears !== saved.heritageYears;
  return (
    <Panel id="figures" title="Key figures" description='Shown on the home page, About page and footer, e.g. "40+ years of Greenway Group heritage". The number of study destinations is counted automatically.'>
      <form onSubmit={(e) => { e.preventDefault(); save({ heritageYears: Number(v.heritageYears) }, () => setSaved(v)); }} noValidate className="max-w-xs">
        <TextField id="s-years" label="Years of Greenway Group heritage" type="number" min={1} max={200} value={v.heritageYears}
          onChange={(heritageYears) => setV({ heritageYears })} error={fieldError("heritageYears")} hint={`Shown as "${v.heritageYears || "?"}+ years"`} />
        <SaveBar pending={pending} result={result} dirty={dirty} />
      </form>
    </Panel>
  );
}

/* ---------- Eligibility ---------- */

function ListEditor({ items, onChange, placeholder, addLabel, inputType = "text", idPrefix }: {
  items: string[]; onChange: (items: string[]) => void; placeholder: string; addLabel: string; inputType?: string; idPrefix: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((item, i) => (
        <div key={i} className="flex gap-2">
          <label htmlFor={`${idPrefix}-${i}`} className="sr-only">Item {i + 1}</label>
          <input id={`${idPrefix}-${i}`} type={inputType} value={item} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} className={cn(adminControl, "min-w-0 flex-1")} />
          <button type="button" aria-label={`Remove "${item || `item ${i + 1}`}"`} disabled={items.length <= 1}
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            className={cn(adminControl, "px-3 text-sm font-semibold hover:bg-[#F3F0E8] disabled:opacity-40")}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ""])} className="self-start text-sm font-semibold text-primary underline">{addLabel}</button>
    </div>
  );
}

function EligibilityForm({ initial }: { initial: SiteSettings["eligibility"] }) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const { pending, result, save } = useSave("eligibility");
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  return (
    <Panel id="eligibility" title="Eligibility check" description='Answers for "What is your yearly budget for study and living?" in the free eligibility check. Shown in this order.'>
      <form onSubmit={(e) => { e.preventDefault(); const clean = { budgetOptions: v.budgetOptions.map((s) => s.trim()).filter(Boolean) }; setV(clean); save(clean, () => setSaved(clean)); }} noValidate className="max-w-xl">
        <ListEditor idPrefix="bud" items={v.budgetOptions} onChange={(budgetOptions) => setV({ budgetOptions })} placeholder="e.g. Up to LKR 5 million" addLabel="Add an option" />
        <SaveBar pending={pending} result={result} dirty={dirty} />
      </form>
    </Panel>
  );
}

/* ---------- Notifications ---------- */

function NotificationsForm({ initial }: { initial: SiteSettings["notifications"] }) {
  const [v, setV] = useState(initial.staffEmails.length ? initial : { staffEmails: [""] });
  const [saved, setSaved] = useState(v);
  const { pending, result, save } = useSave("notifications");
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  return (
    <Panel id="notifications" title="Enquiry alerts" description="Who gets an email for every new enquiry. Use shared inboxes where possible, so alerts aren't missed when someone is away.">
      <form onSubmit={(e) => { e.preventDefault(); const clean = { staffEmails: v.staffEmails.map((s) => s.trim()).filter(Boolean) }; save(clean, () => setSaved(v)); }} noValidate className="max-w-xl">
        <ListEditor idPrefix="ne" inputType="email" items={v.staffEmails} onChange={(staffEmails) => setV({ staffEmails })} placeholder="name@greenwayvisacenter.lk" addLabel="Add an address" />
        {v.staffEmails.filter((s) => s.trim()).length === 0 && <Notice tone="warning" className="mt-3">With no addresses here, alerts go to the STAFF_NOTIFY_EMAILS server setting (if set).</Notice>}
        <SaveBar pending={pending} result={result} dirty={dirty} />
      </form>
    </Panel>
  );
}
