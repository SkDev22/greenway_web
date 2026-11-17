"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { deleteBatch, saveBatch, setRegistration, type BatchInput, type IeltsResult } from "@/app/admin/(console)/ielts/actions";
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
  confirmed: number;
  requested: number;
  seatsLeft: number;
  status: "Open" | "Full" | "Started" | "Closed";
};
type Registration = { id: string; ref: string; name: string; phone: string; batchId: string | null; registration: "requested" | "confirmed" | "cancelled" | null; createdAt: Date };

const statusVariant = { Open: "mint", Full: "cream", Started: "neutral", Closed: "neutral" } as const;
const regVariant = { requested: "info", confirmed: "mint", cancelled: "neutral" } as const;

export function IeltsManager({ batches, registrations, canManage, canRegistrations }: { batches: Batch[]; registrations: Registration[]; canManage: boolean; canRegistrations: boolean }) {
  const [editing, setEditing] = useState<Batch | "new" | null>(null);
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

      {batches.length === 0 && <p className="rounded-2xl border border-dashed border-[#DAD5C8] bg-white px-5 py-10 text-center text-sm text-muted">No batches yet.</p>}

      <ul className="flex flex-col gap-4">
        {batches.map((b) => {
          const regs = registrations.filter((r) => r.batchId === b.id);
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
                {canManage && <Button variant="outline" size="sm" onClick={() => setEditing(b)}>Edit</Button>}
              </div>

              {/* Seats bar */}
              <div className="mt-4">
                <div className="flex justify-between text-[13px] text-muted">
                  <span><strong className="text-heading">{b.confirmed}</strong> confirmed · {b.requested} waiting for confirmation</span>
                  <span>{b.seatsLeft} of {b.seats} seats left</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EEEAE0]" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (b.confirmed / b.seats) * 100)}%` }} />
                </div>
              </div>

              {canRegistrations && regs.length > 0 && (
                <details className="group mt-4" open={b.requested > 0}>
                  <summary className="cursor-pointer text-sm font-semibold text-primary">Registrations ({regs.length})</summary>
                  <RegistrationList regs={regs} full={b.seatsLeft === 0} />
                </details>
              )}
            </li>
          );
        })}
      </ul>

      {editing && <BatchDialog batch={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function RegistrationList({ regs, full }: { regs: Registration[]; full: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const act = (inquiryId: string, status: "requested" | "confirmed" | "cancelled") =>
    start(async () => {
      setError(null);
      const r = await setRegistration({ inquiryId, status });
      if (!r.ok) setError(r.error);
    });

  return (
    <div className="mt-3">
      {error && <Notice tone="error" className="mb-3">{error}</Notice>}
      <div className="relative overflow-x-auto rounded-xl border border-[#EEEAE0]">
        <table className="w-full min-w-[620px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#FBFAF6] text-left text-xs tracking-[.06em] text-muted uppercase">
              <th scope="col" className="px-3 py-2">Name</th>
              <th scope="col" className="px-3 py-2">Phone</th>
              <th scope="col" className="px-3 py-2">Asked</th>
              <th scope="col" className="px-3 py-2">Seat</th>
              <th scope="col" className="px-3 py-2 text-right"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {regs.map((r) => (
              <tr key={r.id} className="border-t border-[#EEEAE0]">
                <td className="px-3 py-2"><Link href={`/admin/inquiries?ref=${r.ref}`} className="font-semibold">{r.name}</Link> <span className="text-xs text-muted">{r.ref}</span></td>
                <td className="px-3 py-2">{r.phone}</td>
                <td className="px-3 py-2 text-muted">{formatDateTime(r.createdAt)}</td>
                <td className="px-3 py-2">{r.registration && <Badge variant={regVariant[r.registration]}>{r.registration}</Badge>}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {r.registration !== "confirmed" && (
                    <button type="button" disabled={pending || full} title={full ? "No seats left" : undefined} onClick={() => act(r.id, "confirmed")} className={cn(adminControl, "h-9 font-semibold text-primary disabled:opacity-40")}>Confirm seat</button>
                  )}
                  {r.registration === "confirmed" && (
                    <button type="button" disabled={pending} onClick={() => act(r.id, "requested")} className={cn(adminControl, "h-9 font-semibold")}>Undo</button>
                  )}
                  {r.registration !== "cancelled" && (
                    <button type="button" disabled={pending} onClick={() => act(r.id, "cancelled")} className="ml-2 text-[13px] font-semibold text-error underline">Cancel</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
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
