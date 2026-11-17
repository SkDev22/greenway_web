"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addNote, assignInquiry, deleteInquiry, updateStatus } from "@/app/admin/(console)/inquiries/actions";
import { setPlacement } from "@/app/admin/(console)/ielts/actions";
import { formatDay } from "@/lib/ielts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CloseIcon, MailIcon, PhoneIcon, SearchIcon, WhatsAppIcon } from "@/components/icons";
import { adminControl, formatDateTime, Notice, PageHeader, StatCard } from "@/components/admin/ui";
import type { InboxFilters, InboxRow, InquiryDetail, InquiryStatus } from "@/lib/admin/inquiries";
import { answerEntries } from "@/lib/eligibility";
import { waLink } from "@/lib/phone";
import { cn } from "@/lib/utils";

// Kept in sync with lib/admin/inquiries.ts (that module is server-only)
const SOURCES = ["Contact", "Eligibility", "IELTS"] as const;
const STATUSES: InquiryStatus[] = ["New", "Contacted", "In progress", "Closed"];
const CLOSED_REASONS = ["Enrolled / visa lodged", "Not eligible", "Not interested", "Couldn't reach them", "Chose another agent", "Duplicate", "Spam", "Other"] as const;
const statusVariant = { New: "info", Contacted: "cream", "In progress": "mint", Closed: "neutral" } as const;
const methodLabel = (m: string) => (m === "Call" ? "Phone call" : m);

/** "Today, 9:12 AM" / "Yesterday, 4:05 PM" / "12 Nov, 10:30 AM" in Sri Lanka time */
function received(d: Date | string) {
  const date = new Date(d);
  const day = (x: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(x);
  const time = new Intl.DateTimeFormat("en-LK", { timeZone: "Asia/Colombo", hour: "numeric", minute: "2-digit" }).format(date);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (day(date) === day(today)) return `Today, ${time}`;
  if (day(date) === day(yesterday)) return `Yesterday, ${time}`;
  return `${new Intl.DateTimeFormat("en-LK", { timeZone: "Asia/Colombo", day: "numeric", month: "short" }).format(date)}, ${time}`;
}

type Props = {
  list: { rows: InboxRow[]; total: number; page: number; pageCount: number };
  kpis: { newToday: number; awaiting: number; inProgress: number; avgReplyHours: number | null };
  filters: InboxFilters;
  selected: InquiryDetail | null;
  missingRef: string | null;
  staffOptions: { id: string; name: string }[];
  currentUserId: string;
  canExport: boolean;
  canDelete: boolean;
  /** Batches for the IELTS section of the panel (only for staff who can register students) */
  ieltsBatches?: PanelBatch[];
};

export function InquiriesInbox({ list, kpis, filters: serverFilters, selected, missingRef, staffOptions, currentUserId, canExport, canDelete, ieltsBatches }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(serverFilters.q ?? "");
  const [loading, startNavigation] = useTransition();
  // Filters respond instantly; the server's results follow
  const [filters, setOptimisticFilters] = useOptimistic(serverFilters, (current, changes: Record<string, string | null>) => ({
    ...current,
    ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, v ?? undefined])),
  }));

  /** Update the URL (the server re-renders with the new filters). Filter changes go back to page 1. */
  const setParams = (changes: Record<string, string | null>, { resetPage = true } = {}) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    if (resetPage && !("page" in changes)) params.delete("page");
    const qs = params.toString();
    startNavigation(() => {
      setOptimisticFilters(changes);
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  };

  // Debounced search
  useEffect(() => {
    if ((filters.q ?? "") === query.trim()) return;
    const t = setTimeout(() => setParams({ q: query.trim() || null }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const exportHref = `/admin/inquiries/export?${new URLSearchParams(
    Object.entries({ source: filters.source, status: filters.status, q: filters.q, mine: filters.mine }).filter((e): e is [string, string] => Boolean(e[1])),
  )}`;

  const avgReply =
    kpis.avgReplyHours == null ? "—" : kpis.avgReplyHours < 1 ? `${Math.max(1, Math.round(kpis.avgReplyHours * 60))} min` : kpis.avgReplyHours < 48 ? `${kpis.avgReplyHours.toFixed(1)} h` : `${Math.round(kpis.avgReplyHours / 24)} days`;

  const from = list.total === 0 ? 0 : (list.page - 1) * 25 + 1;
  const to = Math.min(list.total, list.page * 25);

  return (
    <>
      <PageHeader
        title="Inquiries"
        description="Everything sent through the contact form, the eligibility check and IELTS registration."
        actions={canExport && <a href={exportHref} className={cn(adminControl, "inline-flex items-center font-semibold no-underline hover:bg-[#F3F0E8]")}>Export CSV</a>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="New today" value={kpis.newToday} />
        <StatCard label="Awaiting first reply" value={kpis.awaiting} hint="Status: New" />
        <StatCard label="In progress" value={kpis.inProgress} />
        <StatCard label="Average first reply" value={avgReply} hint="Last 30 days" />
      </div>

      {missingRef && <Notice tone="warning">Enquiry {missingRef} wasn&apos;t found. It may have been deleted.</Notice>}

      <div className="overflow-hidden rounded-2xl border border-[#E6E2D8] bg-white">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#EEEAE0] p-3.5">
          <div role="group" aria-label="Source" className="flex flex-wrap rounded-[10px] bg-[#F3F0E8] p-[3px]">
            {(["All", ...SOURCES] as const).map((s) => {
              const active = (filters.source ?? "All") === s;
              return (
                <button key={s} type="button" aria-pressed={active} onClick={() => setParams({ source: s === "All" ? null : s })}
                  className={cn("h-[38px] rounded-sm px-3 text-[13px] font-semibold", active ? "bg-white text-heading shadow-sm" : "text-muted hover:text-heading")}>
                  {s}
                </button>
              );
            })}
          </div>
          <div className="relative flex-[1_1_220px]">
            <label htmlFor="ad-q" className="sr-only">Search enquiries</label>
            <SearchIcon size={16} className="pointer-events-none absolute top-3.5 left-3 text-[#6B756F]" />
            <input id="ad-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, email, reference…" className={cn(adminControl, "w-full pl-9")} />
          </div>
          <label htmlFor="ad-s" className="sr-only">Status</label>
          <select id="ad-s" value={filters.status ?? ""} onChange={(e) => setParams({ status: e.target.value || null })} className={adminControl}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <label className="flex h-11 cursor-pointer items-center gap-2 rounded-[10px] border border-[#DAD5C8] px-3 text-sm has-checked:border-primary has-checked:bg-mint/40">
            <input type="checkbox" checked={Boolean(filters.mine)} onChange={(e) => setParams({ mine: e.target.checked ? "1" : null })} className="size-4 accent-primary" />
            Assigned to me
          </label>
        </div>

        {/* Table (dimmed while new results load) */}
        <div aria-busy={loading || undefined} className={cn("relative overflow-x-auto transition-opacity", loading && "opacity-60")}>
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead>
              <tr className="bg-[#FBFAF6] text-left text-xs tracking-[.06em] text-muted uppercase">
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Source</th>
                <th scope="col" className="px-4 py-3">Service</th>
                <th scope="col" className="px-4 py-3">Prefers</th>
                <th scope="col" className="px-4 py-3">Received</th>
                <th scope="col" className="px-4 py-3">Assigned</th>
                <th scope="col" className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {list.rows.map((r) => {
                const isSelected = selected?.id === r.id;
                return (
                  <tr
                    key={r.id}
                    // The whole row opens the enquiry; the name is also a button for keyboard and screen-reader users
                    onClick={() => setParams({ ref: r.ref }, { resetPage: false })}
                    className={cn("cursor-pointer border-t border-[#EEEAE0] hover:bg-[#F3F0E8]", r.status === "New" && "bg-[#FFFEFA]", isSelected && "bg-mint/40")}
                  >
                    <td className="px-4 py-3">
                      <button type="button" aria-label={`Open ${r.name}, ${r.ref}`} className="text-left">
                        <strong className={cn("block text-heading underline-offset-2 hover:underline", r.status === "New" && "font-bold")}>{r.name}</strong>
                        <span className="text-xs text-muted">{r.ref}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3">{r.source}</td>
                    <td className="max-w-[220px] truncate px-4 py-3" title={r.service}>{r.service}</td>
                    <td className="px-4 py-3">{methodLabel(r.method)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted">{received(r.createdAt)}</td>
                    <td className="px-4 py-3 text-muted">{r.assignedName ?? "—"}</td>
                    <td className="px-4 py-3"><Badge variant={statusVariant[r.status]}>{r.status}</Badge></td>
                  </tr>
                );
              })}
              {list.rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted">
                    {filters.q || filters.source || filters.status || filters.mine ? "No enquiries match these filters." : "No enquiries yet. They appear here as soon as someone sends a form."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEEAE0] px-4 py-3 text-[13px] text-muted">
          <span>{list.total === 0 ? "0 enquiries" : `Showing ${from}–${to} of ${list.total}`}</span>
          <div className="flex gap-1.5">
            <button type="button" disabled={list.page <= 1} onClick={() => setParams({ page: String(list.page - 1) }, { resetPage: false })} className={cn(adminControl, "h-10 font-semibold disabled:opacity-50")}>Previous</button>
            <button type="button" disabled={list.page >= list.pageCount} onClick={() => setParams({ page: String(list.page + 1) }, { resetPage: false })} className={cn(adminControl, "h-10 font-semibold disabled:opacity-50")}>Next</button>
          </div>
        </div>
      </div>

      {selected && (
        <DetailDrawer
          key={selected.id}
          inquiry={selected}
          staffOptions={staffOptions}
          currentUserId={currentUserId}
          canDelete={canDelete}
          ieltsBatches={ieltsBatches}
          onClose={() => setParams({ ref: null }, { resetPage: false })}
        />
      )}
    </>
  );
}

/* ---------- Detail drawer ---------- */

function DetailDrawer({
  inquiry,
  staffOptions,
  currentUserId,
  canDelete,
  ieltsBatches,
  onClose,
}: {
  inquiry: InquiryDetail;
  staffOptions: { id: string; name: string }[];
  currentUserId: string;
  canDelete: boolean;
  ieltsBatches?: PanelBatch[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<InquiryStatus>(inquiry.status);
  const [closedReason, setClosedReason] = useState<string>(inquiry.closedReason ?? "");
  const [note, setNote] = useState("");

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      prev?.focus();
    };
  }, []);

  const act = (fn: () => Promise<{ ok: true } | { ok: false; error: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error);
      else after?.();
    });

  const statusDirty = status !== inquiry.status || (status === "Closed" && closedReason !== (inquiry.closedReason ?? ""));
  const answers = answerEntries(inquiry.answers);
  const firstName = inquiry.name.split(" ")[0];

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/35" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="det-h"
        className="flex h-full w-[min(500px,100%)] flex-col gap-5 overflow-y-auto bg-white p-5 text-ink shadow-[-30px_0_60px_-30px_rgb(0_0_0/0.4)] md:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs text-muted">{inquiry.ref} · {inquiry.source} · {formatDateTime(inquiry.createdAt)}</span>
            <h2 id="det-h" className="mt-1 font-display text-[26px] leading-tight text-heading">{inquiry.name}</h2>
            <Badge variant={statusVariant[inquiry.status]} className="mt-2">{inquiry.status}{inquiry.status === "Closed" && inquiry.closedReason ? ` · ${inquiry.closedReason}` : ""}</Badge>
          </div>
          <button type="button" data-autofocus onClick={onClose} aria-label="Close details" className="inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] border border-[#DAD5C8]">
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Quick contact */}
        <div className="flex gap-2">
          <a href={waLink(inquiry.phoneE164)} target="_blank" rel="noopener noreferrer" className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-whatsapp text-sm font-semibold text-white no-underline hover:text-white">
            <WhatsAppIcon size={16} /> WhatsApp
          </a>
          <a href={`tel:${inquiry.phoneE164}`} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[#DAD5C8] text-sm font-semibold text-heading no-underline hover:bg-[#F3F0E8]">
            <PhoneIcon size={16} /> Call
          </a>
          {inquiry.email && (
            <a href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Your enquiry ${inquiry.ref} – Greenway Visa Center`)}`} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[#DAD5C8] text-sm font-semibold text-heading no-underline hover:bg-[#F3F0E8]">
              <MailIcon size={16} /> Email
            </a>
          )}
        </div>

        {/* Details */}
        <dl className="m-0 grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-sm">
          <dt className="text-muted">Service</dt><dd className="m-0 font-semibold">{inquiry.service}</dd>
          <dt className="text-muted">Phone</dt><dd className="m-0">{inquiry.phone}</dd>
          {inquiry.email && (<><dt className="text-muted">Email</dt><dd className="m-0 break-all">{inquiry.email}</dd></>)}
          <dt className="text-muted">Prefers</dt><dd className="m-0">{methodLabel(inquiry.method)}</dd>
          {inquiry.ieltsBatchId && (<><dt className="text-muted">IELTS batch</dt><dd className="m-0">{inquiry.batchName ?? "Batch"}{inquiry.ieltsRegistration && <Badge variant={inquiry.ieltsRegistration === "registered" ? "mint" : inquiry.ieltsRegistration === "cancelled" ? "neutral" : "info"} className="ml-2">{inquiry.ieltsRegistration === "registered" ? "Registered" : inquiry.ieltsRegistration === "cancelled" ? "Cancelled" : "Interested (no seat)"}</Badge>}</dd></>)}
          <dt className="text-muted">Consent</dt><dd className="m-0">{inquiry.consentAt ? `Given ${formatDateTime(inquiry.consentAt)}` : "Not recorded"}</dd>
          {inquiry.locale !== "en" && (<><dt className="text-muted">Language</dt><dd className="m-0">{inquiry.locale}</dd></>)}
        </dl>

        {inquiry.message && (
          <div className="rounded-xl bg-[#F6F5F1] px-4 py-3 text-sm">
            <span className="text-[13px] text-muted">Message</span>
            <p className="mt-1 whitespace-pre-wrap text-ink">{inquiry.message}</p>
          </div>
        )}

        {answers.length > 0 && (
          <div className="rounded-xl border border-[#EEEAE0] px-4 py-3">
            <h3 className="mb-2 text-[13px] text-muted">Eligibility answers{inquiry.eligibilityResult && <> · result shown: <strong className="text-heading">{inquiry.eligibilityResult}</strong></>}{inquiry.eligibilityVersion != null && <span className="text-muted"> (form v{inquiry.eligibilityVersion})</span>}</h3>
            <dl className="m-0 grid grid-cols-[130px_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
              {answers.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="m-0">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {error && <Notice tone="error">{error}</Notice>}

        {ieltsBatches && <IeltsPlacement inquiry={inquiry} batches={ieltsBatches} />}

        {/* Status */}
        <div className="flex flex-col gap-2">
          <label htmlFor="det-s" className="text-sm font-semibold">Status</label>
          <div className="flex flex-wrap gap-2">
            <select id="det-s" value={status} onChange={(e) => setStatus(e.target.value as InquiryStatus)} className={cn(adminControl, "flex-1")}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            {status === "Closed" && (
              <select aria-label="Why is it closed?" value={closedReason} onChange={(e) => setClosedReason(e.target.value)} className={cn(adminControl, "flex-1")}>
                <option value="">Why is it closed?</option>
                {CLOSED_REASONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            )}
            <Button size="sm" disabled={pending || !statusDirty || (status === "Closed" && !closedReason)}
              onClick={() => act(() => updateStatus({ id: inquiry.id, status, closedReason: status === "Closed" ? (closedReason as (typeof CLOSED_REASONS)[number]) : undefined }))}>
              Save
            </Button>
          </div>
        </div>

        {/* Assign */}
        <div className="flex flex-col gap-2">
          <label htmlFor="det-a" className="text-sm font-semibold">Assigned to</label>
          <div className="flex flex-wrap gap-2">
            <select id="det-a" value={inquiry.assignedTo ?? ""} disabled={pending}
              onChange={(e) => act(() => assignInquiry({ id: inquiry.id, userId: e.target.value || null }))}
              className={cn(adminControl, "flex-1")}>
              <option value="">Nobody yet</option>
              {staffOptions.map((s) => <option key={s.id} value={s.id}>{s.name}{s.id === currentUserId ? " (me)" : ""}</option>)}
            </select>
            {inquiry.assignedTo !== currentUserId && (
              <Button variant="outline" size="sm" disabled={pending} onClick={() => act(() => assignInquiry({ id: inquiry.id, userId: currentUserId }))}>Assign to me</Button>
            )}
          </div>
        </div>

        {/* Note */}
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => addNote({ id: inquiry.id, body: note }), () => setNote(""));
          }}
        >
          <label htmlFor="det-n" className="text-sm font-semibold">Add a note</label>
          <textarea id="det-n" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000}
            placeholder={`Called ${firstName}, sending the document checklist…`} className={cn(adminControl, "h-auto py-2.5 leading-normal")} />
          <Button type="submit" size="sm" disabled={pending || !note.trim()} className="self-end">Save note</Button>
        </form>

        {/* Timeline */}
        <div>
          <h3 className="mb-3 text-sm tracking-[.06em] text-muted uppercase">Timeline</h3>
          <ol className="flex flex-col gap-3.5 text-sm">
            {inquiry.events.map((e) => (
              <li key={e.id} className="flex gap-2.5">
                <span aria-hidden="true" className={cn("mt-[6px] size-2.5 shrink-0 rounded-full", e.type === "created" ? "bg-primary" : e.type === "note" ? "bg-gold" : "bg-[#9AA59F]")} />
                <span className="min-w-0">
                  {e.type === "created" && <>Received via the {inquiry.source.toLowerCase()} form</>}
                  {e.type === "status" && <><strong>{e.actorName ?? "Someone"}</strong> changed status {e.fromStatus} → {e.toStatus}{e.body ? ` (${e.body})` : ""}</>}
                  {e.type === "assigned" && <><strong>{e.actorName ?? "Someone"}</strong> {e.body ? <>assigned it to {e.body}</> : "removed the assignment"}</>}
                  {e.type === "ielts" && <><strong>{e.actorName ?? "Someone"}</strong> {e.body}</>}
                  {e.type === "note" && (
                    <>
                      <strong>{e.actorName ?? "Someone"}</strong> added a note
                      <span className="mt-1 block rounded-lg bg-[#F6F5F1] px-3 py-2 whitespace-pre-wrap">{e.body}</span>
                    </>
                  )}
                  <span className="block text-xs text-muted">{formatDateTime(e.createdAt)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        {inquiry.previous.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm tracking-[.06em] text-muted uppercase">Other enquiries from this number</h3>
            <ul className="flex flex-col gap-1.5 text-sm">
              {inquiry.previous.map((p) => (
                <li key={p.ref}>
                  <Link href={`/admin/inquiries?ref=${p.ref}`} scroll={false} className="font-semibold">{p.ref}</Link>{" "}
                  <span className="text-muted">· {p.service} · {formatDateTime(p.createdAt)} · {p.status}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {canDelete && (
          <div className="mt-auto border-t border-[#EEEAE0] pt-4">
            <button type="button" disabled={pending}
              onClick={() => {
                if (window.confirm(`Delete ${inquiry.ref} (${inquiry.name}) permanently? Use this for privacy requests. It can't be undone.`)) {
                  act(() => deleteInquiry({ id: inquiry.id }), onClose);
                }
              }}
              className="text-sm font-semibold text-error underline">
              Delete this enquiry
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------- IELTS batch (register, move, cancel) ---------- */

export type PanelBatch = { id: string; name: string; startsOn: string; seats: number; registered: number; status: "Open" | "Full" | "Started" | "Closed" };

const PLACEMENT_LABELS = { interested: "Interested (no seat)", registered: "Registered (uses a seat)", cancelled: "Cancelled" } as const;

function IeltsPlacement({ inquiry, batches }: { inquiry: InquiryDetail; batches: PanelBatch[] }) {
  const isIelts = inquiry.source === "IELTS" || Boolean(inquiry.ieltsBatchId);
  const [open, setOpen] = useState(isIelts);
  const [batchId, setBatchId] = useState(inquiry.ieltsBatchId ?? "");
  const [status, setStatus] = useState<keyof typeof PLACEMENT_LABELS>(inquiry.ieltsRegistration ?? "registered");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="self-start text-sm font-semibold text-primary underline">Add to an IELTS batch</button>;
  }

  // Closed or started batches only appear if this enquiry is already in them
  const options = batches.filter((b) => b.status === "Open" || b.status === "Full" || b.id === inquiry.ieltsBatchId);
  const dirty = batchId !== (inquiry.ieltsBatchId ?? "") || (batchId !== "" && status !== inquiry.ieltsRegistration);
  const save = () =>
    start(async () => {
      setError(null);
      const r = await setPlacement({ inquiryId: inquiry.id, batchId: batchId || null, status });
      if (!r.ok) setError(r.error);
    });

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#EEEAE0] p-3.5">
      <h3 className="text-sm font-semibold">IELTS batch</h3>
      {options.length === 0 && !inquiry.ieltsBatchId ? (
        <p className="text-[13px] text-muted">No open batches. Add one in Admin → IELTS batches.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <select aria-label="IELTS batch" value={batchId} onChange={(e) => setBatchId(e.target.value)} className={cn(adminControl, "min-w-0 flex-[2_1_200px]")}>
              <option value="">Not in a batch</option>
              {options.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · starts {formatDay(b.startsOn, { weekday: false, year: false })} · {Math.max(0, b.seats - b.registered)} seats left
                </option>
              ))}
            </select>
            {batchId && (
              <select aria-label="IELTS status" value={status} onChange={(e) => setStatus(e.target.value as keyof typeof PLACEMENT_LABELS)} className={cn(adminControl, "min-w-0 flex-[1_1_160px]")}>
                {(Object.keys(PLACEMENT_LABELS) as (keyof typeof PLACEMENT_LABELS)[]).map((s) => <option key={s} value={s}>{PLACEMENT_LABELS[s]}</option>)}
              </select>
            )}
            <Button size="sm" disabled={pending || !dirty} onClick={save}>{pending ? "Saving…" : "Save"}</Button>
          </div>
          <p className="text-[12px] text-muted">Register when they enrol. Interested people use no seat; the website counts registered students only.</p>
        </>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
