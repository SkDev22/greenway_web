"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { addStudent, deleteBatch, saveBatch, setPlacement, type AddStudentResult, type BatchInput, type IeltsResult } from "@/app/admin/(console)/ielts/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/icons";
import { adminControl, formatDateTime, Notice } from "@/components/admin/ui";
import { formatDay, formatLkr, IELTS_MODES, todayInColombo } from "@/lib/ielts";
import { cn } from "@/lib/utils";

type Batch = {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string | null;
  schedule: string;
  mode: (typeof IELTS_MODES)[number];
  seats: number;
  feeLkr: number | null;
  showFee: boolean;
  registrationOpen: boolean;
  registered: number;
  interested: number;
  seatsLeft: number;
  status: "Open" | "Full" | "Started" | "Closed";
};
type Person = { id: string; ref: string; name: string; phone: string; batchId: string | null; registration: "interested" | "registered" | "cancelled" | null; createdAt: Date };

const statusVariant = { Open: "mint", Full: "cream", Started: "neutral", Closed: "neutral" } as const;

export function IeltsManager({ batches, registrations, canManage, canRegistrations }: { batches: Batch[]; registrations: Person[]; canManage: boolean; canRegistrations: boolean }) {
  const [editing, setEditing] = useState<Batch | "new" | null>(null);
  const [adding, setAdding] = useState<Batch | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const nextOnSite = batches.find((b) => b.status === "Open");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Notice tone={nextOnSite ? "success" : "warning"} className="flex-1">
          {nextOnSite ? (
            <>Website shows: <strong>{nextOnSite.name}</strong>, starting {formatDay(nextOnSite.startsOn)} · {nextOnSite.seatsLeft} of {nextOnSite.seats} seats left.</>
          ) : batches.some((b) => b.status === "Full") ? (
            <>Website shows: <strong>“Current batches are full · Join the waiting list”</strong>. Add seats or a new batch.</>
          ) : (
            <>Website shows: <strong>“New batches announced soon · Register your interest”</strong>. Add a batch to show a start date.</>
          )}
        </Notice>
        {canManage && <Button onClick={() => setEditing("new")}>Add batch</Button>}
      </div>

      <details className="rounded-xl border border-[#E6E2D8] bg-white px-4 py-3 text-sm">
        <summary className="cursor-pointer font-semibold text-heading">How seats are counted</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          <li><strong className="text-heading">Interested</strong>: picked this batch on the website contact form. Uses <strong>no seat</strong>. Follow up, then register them when they enrol.</li>
          <li><strong className="text-heading">Registered</strong>: enrolled by staff (from this page, or from the enquiry in Inquiries). <strong>Uses a seat.</strong></li>
          <li>Walk-in, phone or WhatsApp students: press <strong>Add student</strong> on the batch.</li>
          <li>Seats left on the website = seats − registered.</li>
        </ul>
      </details>

      {message && <Notice tone="success">{message}</Notice>}
      {batches.length === 0 && <p className="rounded-2xl border border-dashed border-[#DAD5C8] bg-white px-5 py-10 text-center text-sm text-muted">No batches yet.</p>}

      <ul className="flex flex-col gap-4">
        {batches.map((b) => {
          const people = registrations.filter((r) => r.batchId === b.id);
          const registered = people.filter((p) => p.registration === "registered");
          const interested = people.filter((p) => p.registration === "interested");
          const cancelled = people.filter((p) => p.registration === "cancelled");
          return (
            <li key={b.id} id={`batch-${b.id}`} className="scroll-mt-6 rounded-2xl border border-[#E6E2D8] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl text-heading">{b.name}</h2>
                    <Badge variant={statusVariant[b.status]}>{b.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    Starts {formatDay(b.startsOn)}{b.endsOn ? ` · ends ${formatDay(b.endsOn)}` : ""} · {b.schedule} · {b.mode}
                    {b.feeLkr != null && <> · {formatLkr(b.feeLkr)} {b.showFee ? "(shown on website)" : "(hidden)"}</>}
                  </p>
                </div>
                <div className="flex gap-2">
                  {canRegistrations && <Button size="sm" onClick={() => { setMessage(null); setAdding(b); }} disabled={b.seatsLeft === 0}>Add student</Button>}
                  {canManage && <Button variant="outline" size="sm" onClick={() => setEditing(b)}>Edit</Button>}
                </div>
              </div>

              {/* Seats bar */}
              <div className="mt-4">
                <div className="flex flex-wrap justify-between gap-2 text-[13px] text-muted">
                  <span><strong className="text-heading">{b.registered}</strong> registered · {b.interested} interested (no seat)</span>
                  <span>{b.seatsLeft} of {b.seats} seats left</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EEEAE0]" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (b.registered / b.seats) * 100)}%` }} />
                </div>
              </div>

              {canRegistrations && (
                <div className="mt-4 flex flex-col gap-3">
                  <PeopleList title={`Registered (${registered.length} of ${b.seats})`} people={registered} batch={b} kind="registered" empty="No one registered yet." />
                  {interested.length > 0 && <PeopleList title={`Interested (${interested.length})`} people={interested} batch={b} kind="interested" empty="" />}
                  {cancelled.length > 0 && <PeopleList title={`Cancelled (${cancelled.length})`} people={cancelled} batch={b} kind="cancelled" empty="" collapsed />}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {editing && <BatchDialog batch={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {adding && <AddStudentDialog batch={adding} onClose={() => setAdding(null)} onDone={(m) => { setAdding(null); setMessage(m); }} />}
    </>
  );
}

function PeopleList({ title, people, batch, kind, empty, collapsed = false }: { title: string; people: Person[]; batch: Batch; kind: "registered" | "interested" | "cancelled"; empty: string; collapsed?: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const act = (inquiryId: string, status: "interested" | "registered" | "cancelled" | null) =>
    start(async () => {
      setError(null);
      const r = await setPlacement({ inquiryId, batchId: status ? batch.id : null, status: status ?? "interested" });
      if (!r.ok) setError(r.error);
    });
  const full = batch.seatsLeft === 0;

  return (
    <details open={!collapsed} className="rounded-xl border border-[#EEEAE0]">
      <summary className={cn("cursor-pointer px-3 py-2.5 text-sm font-semibold", kind === "registered" ? "text-primary" : kind === "interested" ? "text-[#1D4E7A]" : "text-muted")}>{title}</summary>
      {error && <Notice tone="error" className="mx-3 mb-3">{error}</Notice>}
      {people.length === 0 ? (
        <p className="px-3 pb-3 text-[13px] text-muted">{empty}</p>
      ) : (
        <div className="relative overflow-x-auto border-t border-[#EEEAE0]">
          <table className="w-full min-w-[620px] border-collapse text-sm">
            <tbody>
              {people.map((p) => (
                <tr key={p.id} className="border-t border-[#EEEAE0] first:border-t-0">
                  <td className="px-3 py-2"><Link href={`/admin/inquiries?ref=${p.ref}`} className="font-semibold">{p.name}</Link> <span className="text-xs text-muted">{p.ref}</span></td>
                  <td className="px-3 py-2">{p.phone}</td>
                  <td className="px-3 py-2 text-muted">{formatDateTime(p.createdAt)}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    {kind !== "registered" && (
                      <button type="button" disabled={pending || full} title={full ? "No seats left" : undefined} onClick={() => act(p.id, "registered")} className={cn(adminControl, "h-9 font-semibold text-primary disabled:opacity-40")}>Register</button>
                    )}
                    {kind === "registered" && (
                      <button type="button" disabled={pending} onClick={() => window.confirm(`Cancel ${p.name}'s place? Their seat becomes free.`) && act(p.id, "cancelled")} className="text-[13px] font-semibold text-error underline">Cancel place</button>
                    )}
                    {kind === "interested" && (
                      <button type="button" disabled={pending} onClick={() => act(p.id, null)} className="ml-3 text-[13px] font-semibold text-muted underline">Remove</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}

function AddStudentDialog({ batch, onClose, onDone }: { batch: Batch; onClose: () => void; onDone: (msg: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<AddStudentResult | null>(null);
  const [v, setV] = useState({ name: "", phone: "", email: "", channel: "Walk-in" as "Walk-in" | "Phone" | "WhatsApp" });
  const err = (k: string) => (result && !result.ok ? result.fieldErrors?.[k] : undefined);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} aria-labelledby="as-h" onClose={onClose} onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto w-[min(520px,calc(100%-32px))] rounded-2xl border border-[#E6E2D8] bg-white p-0 text-ink shadow-[0_40px_80px_-30px_rgb(0_0_0/0.45)] backdrop:bg-ink/40">
      <form
        noValidate
        className="flex flex-col gap-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await addStudent({ batchId: batch.id, ...v });
            setResult(r);
            if (r.ok) onDone(r.reused ? `${v.name} registered in “${batch.name}”, using their existing enquiry ${r.reused}.` : `${v.name} registered in “${batch.name}”.`);
          });
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="as-h" className="font-display text-[22px] text-heading">Add student</h2>
            <p className="text-sm text-muted">{batch.name} · {batch.seatsLeft} seats left</p>
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#DAD5C8]"><CloseIcon size={18} /></button>
        </div>
        {result && !result.ok && <Notice tone="error">{result.error}</Notice>}
        <label className="flex flex-col gap-1.5 text-sm font-semibold">Full name
          <input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={cn(adminControl, "w-full")} />
          {err("name") && <span className="text-[13px] font-normal text-error">{err("name")}</span>}
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Phone / WhatsApp
            <input value={v.phone} inputMode="tel" placeholder="077 123 4567" onChange={(e) => setV({ ...v, phone: e.target.value })} className={cn(adminControl, "w-full")} />
            {err("phone") && <span className="text-[13px] font-normal text-error">{err("phone")}</span>}
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Email <span className="font-normal text-muted">(optional)</span>
            <input value={v.email} type="email" onChange={(e) => setV({ ...v, email: e.target.value })} className={cn(adminControl, "w-full")} />
            {err("email") && <span className="text-[13px] font-normal text-error">{err("email")}</span>}
          </label>
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 p-0 text-sm font-semibold">How did they register?</legend>
          <div className="flex flex-wrap gap-2">
            {(["Walk-in", "Phone", "WhatsApp"] as const).map((c) => (
              <label key={c} className={cn("flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm", v.channel === c ? "border-primary bg-mint font-semibold" : "border-[#DAD5C8]")}>
                <input type="radio" name="channel" checked={v.channel === c} onChange={() => setV({ ...v, channel: c })} className="accent-primary" />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-[13px] text-muted">They're registered straight away (uses a seat). If an enquiry from this phone number already exists, it's used instead of creating a duplicate. No emails are sent.</p>
        <Button type="submit" disabled={pending} className="self-start">{pending ? "Registering…" : "Register student"}</Button>
      </form>
    </dialog>
  );
}

function BatchDialog({ batch, onClose }: { batch: Batch | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<IeltsResult | null>(null);
  const today = todayInColombo();
  const [v, setV] = useState<BatchInput>(() => ({
    id: batch?.id,
    name: batch?.name ?? "",
    startsOn: batch?.startsOn ?? today,
    endsOn: batch?.endsOn ?? "",
    schedule: batch?.schedule ?? "",
    mode: batch?.mode ?? "In office",
    seats: batch?.seats ?? 20,
    feeLkr: batch?.feeLkr ?? "",
    showFee: batch?.showFee ?? false,
    registrationOpen: batch?.registrationOpen ?? true,
  }));
  const set = <K extends keyof BatchInput>(k: K, val: BatchInput[K]) => setV((s) => ({ ...s, [k]: val }));
  const err = (k: string) => (result && !result.ok ? result.fieldErrors?.[k] : undefined);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const field = (label: string, id: string, input: React.ReactNode, key: string, hint?: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {input}
      {hint && !err(key) && <span className="text-[12px] text-muted">{hint}</span>}
      {err(key) && <span className="text-[13px] text-error">{err(key)}</span>}
    </div>
  );

  return (
    <dialog ref={ref} aria-labelledby="bd-h" onClose={onClose} onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto w-[min(600px,calc(100%-32px))] rounded-2xl border border-[#E6E2D8] bg-white p-0 text-ink shadow-[0_40px_80px_-30px_rgb(0_0_0/0.45)] backdrop:bg-ink/40">
      <form
        noValidate
        className="flex max-h-[calc(100dvh-48px)] flex-col gap-4 overflow-y-auto p-6"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveBatch(v);
            setResult(r);
            if (r.ok) ref.current?.close();
          });
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="bd-h" className="font-display text-[22px] text-heading">{batch ? "Edit batch" : "Add batch"}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#DAD5C8]"><CloseIcon size={18} /></button>
        </div>
        {result && !result.ok && <Notice tone="error">{result.error}</Notice>}

        {field("Name", "b-name", <input id="b-name" value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. January weekday batch" className={cn(adminControl, "w-full")} />, "name")}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("Start date", "b-start", <input id="b-start" type="date" value={v.startsOn} onChange={(e) => set("startsOn", e.target.value)} className={cn(adminControl, "w-full")} />, "startsOn")}
          {field("End date", "b-end", <input id="b-end" type="date" min={v.startsOn} value={v.endsOn ?? ""} onChange={(e) => set("endsOn", e.target.value)} className={cn(adminControl, "w-full")} />, "endsOn", "Optional")}
        </div>
        {field("Schedule", "b-sched", <input id="b-sched" value={v.schedule} onChange={(e) => set("schedule", e.target.value)} placeholder="e.g. Mon–Wed, 6–8 PM" className={cn(adminControl, "w-full")} />, "schedule")}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("Where", "b-mode", (
            <select id="b-mode" value={v.mode} onChange={(e) => set("mode", e.target.value as BatchInput["mode"])} className={cn(adminControl, "w-full")}>
              {IELTS_MODES.map((m) => <option key={m}>{m}</option>)}
            </select>
          ), "mode")}
          {field("Seats", "b-seats", <input id="b-seats" type="number" min={1} value={String(v.seats)} onChange={(e) => set("seats", e.target.value as unknown as number)} className={cn(adminControl, "w-full")} />, "seats")}
        </div>
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
          {field("Fee (LKR)", "b-fee", <input id="b-fee" type="number" min={0} value={v.feeLkr === undefined ? "" : String(v.feeLkr)} onChange={(e) => set("feeLkr", e.target.value as unknown as number)} className={cn(adminControl, "w-full")} />, "feeLkr", "Optional")}
          <label className="flex h-11 items-center gap-2.5 text-sm">
            <input type="checkbox" checked={v.showFee} onChange={(e) => set("showFee", e.target.checked)} className="size-5 accent-primary" />
            Show the fee on the website
          </label>
        </div>
        <label className="flex items-start gap-2.5 rounded-xl border border-[#EEEAE0] p-3 text-sm">
          <input type="checkbox" checked={v.registrationOpen} onChange={(e) => set("registrationOpen", e.target.checked)} className="mt-0.5 size-5 accent-primary" />
          <span><strong className="block text-heading">Registration open</strong><span className="text-muted">Untick to stop showing this batch on the website (people already registered stay registered).</span></span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEEAE0] pt-4">
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : batch ? "Save batch" : "Add batch"}</Button>
          {batch && (
            <button type="button" disabled={pending} className="text-sm font-semibold text-error underline"
              onClick={() => {
                if (!window.confirm(`Delete “${batch.name}”? This can't be undone.`)) return;
                start(async () => {
                  const r = await deleteBatch(batch.id);
                  setResult(r);
                  if (r.ok) ref.current?.close();
                });
              }}>
              Delete batch
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
