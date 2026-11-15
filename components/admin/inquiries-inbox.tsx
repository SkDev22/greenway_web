"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { CloseIcon, MoreIcon, SearchIcon } from "@/components/icons";
import type { Inquiry, InquiryStatus } from "@/lib/sample-inquiries";
import { cn } from "@/lib/utils";

const TABS = ["All", "Contact", "Eligibility", "Booking", "IELTS"] as const;
const STATUSES: InquiryStatus[] = ["New", "Contacted", "In progress", "Closed"];
const statusVariant = { New: "info", Contacted: "cream", "In progress": "mint", Closed: "neutral" } as const;

const control = "h-11 rounded-[10px] border border-[#DAD5C8] bg-white px-3 text-sm text-ink dark:border-border dark:bg-surface dark:text-foreground";

export function InquiriesInbox({ inquiries }: { inquiries: Inquiry[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<InquiryStatus | "">("");
  const [selected, setSelected] = useState<Inquiry | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inquiries.filter(
      (r) =>
        (tab === "All" || r.source === tab) &&
        (!status || r.status === status) &&
        (!q || `${r.name} ${r.ref} ${r.service}`.toLowerCase().includes(q)),
    );
  }, [inquiries, tab, query, status]);

  const kpis = [
    { label: "New today", value: "[00]" },
    { label: "Awaiting reply", value: "[00]" },
    { label: "Appointments this week", value: "[00]" },
    { label: "IELTS seats left", value: "[00]" },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] text-heading">Inquiries</h1>
          <p className="mt-1 text-sm text-muted">
            From contact, eligibility, booking and IELTS forms · <Badge variant="cream" className="px-2 py-0.5">Sample data</Badge>
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={cn(control, "font-semibold")}>Export CSV</button>
          <button type="button" className="h-11 rounded-[10px] bg-primary px-3.5 text-sm font-semibold text-on-primary">New inquiry</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-[14px] border border-[#E6E2D8] bg-white p-4 dark:border-border dark:bg-surface">
            <span className="text-[13px] text-muted">{k.label}</span>
            <strong className="block font-display text-[28px] text-heading">{k.value}</strong>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-[#E6E2D8] bg-white dark:border-border dark:bg-surface">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#EEEAE0] p-3.5 dark:border-border">
          <div role="group" aria-label="Source" className="flex flex-wrap rounded-[10px] bg-[#F3F0E8] p-[3px] dark:bg-background">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
                className={cn("h-[38px] rounded-sm px-3 text-[13px] font-semibold", tab === t ? "bg-white text-heading shadow-sm dark:bg-surface" : "text-muted")}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="relative flex-[1_1_220px]">
            <label htmlFor="ad-q" className="sr-only">Search inquiries</label>
            <SearchIcon size={16} className="pointer-events-none absolute top-3.5 left-3 text-[#6B756F]" />
            <input id="ad-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, reference…" className={cn(control, "w-full pl-9")} />
          </div>
          <label htmlFor="ad-s" className="sr-only">Status</label>
          <select id="ad-s" value={status} onChange={(e) => setStatus(e.target.value as InquiryStatus | "")} className={control}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {/* `relative` keeps absolutely positioned children (the sr-only "Actions" label) inside the scroller */}
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="bg-[#FBFAF6] text-left text-xs tracking-[.06em] text-muted uppercase dark:bg-background">
                <th scope="col" className="w-11 px-3.5 py-3"><input type="checkbox" aria-label="Select all" className="size-[18px] accent-primary" /></th>
                <th scope="col" className="px-2 py-3">Name</th>
                <th scope="col" className="px-2 py-3">Source</th>
                <th scope="col" className="px-2 py-3">Service</th>
                <th scope="col" className="px-2 py-3">Contact</th>
                <th scope="col" className="px-2 py-3">Received</th>
                <th scope="col" className="px-2 py-3">Status</th>
                <th scope="col" className="px-3.5 py-3 text-right"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.ref} className={cn("border-t border-[#EEEAE0] hover:bg-[#F7F5EF] dark:border-border dark:hover:bg-background", r.status === "New" && "bg-[#FFFEFA] dark:bg-transparent")}>
                  <td className="px-3.5 py-3"><input type="checkbox" aria-label={`Select ${r.name}`} className="size-[18px] accent-primary" /></td>
                  <td className="px-2 py-3">
                    <button type="button" onClick={() => setSelected(r)} className="min-h-11 text-left">
                      <strong className="block text-heading">{r.name}</strong>
                      <span className="text-xs text-muted">{r.ref}</span>
                    </button>
                  </td>
                  <td className="px-2 py-3 text-muted-strong">{r.source}</td>
                  <td className="px-2 py-3">{r.service}</td>
                  <td className="px-2 py-3 text-muted-strong">{r.method}</td>
                  <td className="px-2 py-3 text-muted-strong">{r.received}</td>
                  <td className="px-2 py-3"><Badge variant={statusVariant[r.status]}>{r.status}</Badge></td>
                  <td className="px-3.5 py-3 text-right">
                    <button type="button" aria-label={`More actions for ${r.name}`} className="inline-flex size-10 items-center justify-center rounded-[10px] hover:bg-[#F3F0E8] dark:hover:bg-background">
                      <MoreIcon size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-muted">No inquiries match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEEAE0] px-3.5 py-3 text-[13px] text-muted dark:border-border">
          <span>Showing {rows.length} of {inquiries.length}</span>
          <div className="flex gap-1.5">
            <button type="button" className={cn(control, "h-10 font-semibold")}>Previous</button>
            <button type="button" className={cn(control, "h-10 font-semibold")}>Next</button>
          </div>
        </div>
      </div>

      {selected && <DetailDrawer inquiry={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function DetailDrawer({ inquiry, onClose }: { inquiry: Inquiry; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/35" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="det-h"
        className="flex h-full w-[min(460px,100%)] flex-col gap-[18px] overflow-y-auto bg-white p-6 text-ink shadow-[-30px_0_60px_-30px_rgb(0_0_0/0.4)] dark:bg-surface dark:text-foreground"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs text-muted">{inquiry.ref} · {inquiry.source}</span>
            <h2 id="det-h" className="mt-1 font-display text-[26px] text-heading">{inquiry.name}</h2>
          </div>
          <button type="button" data-autofocus onClick={onClose} aria-label="Close details" className="inline-flex size-11 items-center justify-center rounded-[10px] border border-[#DAD5C8] dark:border-border">
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="flex gap-2">
          <a href="#" className="flex h-11 flex-1 items-center justify-center rounded-[10px] bg-whatsapp text-sm font-semibold text-white no-underline hover:text-white">WhatsApp</a>
          <a href="#" className="flex h-11 flex-1 items-center justify-center rounded-[10px] border border-[#DAD5C8] text-sm font-semibold text-heading no-underline dark:border-border">Call</a>
          <a href="#" className="flex h-11 flex-1 items-center justify-center rounded-[10px] border border-[#DAD5C8] text-sm font-semibold text-heading no-underline dark:border-border">Book</a>
        </div>
        <dl className="m-0 grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-sm">
          <dt className="text-muted">Service</dt><dd className="m-0 font-semibold">{inquiry.service}</dd>
          <dt className="text-muted">Phone</dt><dd className="m-0">077 XXX XXXX</dd>
          <dt className="text-muted">Prefers</dt><dd className="m-0">{inquiry.method}</dd>
          <dt className="text-muted">Received</dt><dd className="m-0">{inquiry.received}</dd>
          <dt className="text-muted">Answers</dt><dd className="m-0 text-muted-strong">Goal: Study · Australia · 18–24 · A/L · IELTS 6.5+</dd>
        </dl>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="det-s" className="text-sm font-semibold">Status</label>
          <select id="det-s" defaultValue={inquiry.status} className={control}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="det-a" className="text-sm font-semibold">Assigned to</label>
          <select id="det-a" className={control}><option>[Consultant name]</option></select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="det-n" className="text-sm font-semibold">Add a note</label>
          <textarea id="det-n" rows={3} placeholder="Called, will send document checklist…" className={cn(control, "h-auto py-2.5 leading-normal")} />
          <button type="button" className="h-11 self-end rounded-[10px] bg-primary px-4 text-sm font-semibold text-on-primary">Save note</button>
        </div>
        <div>
          <h3 className="mb-2.5 text-sm tracking-[.06em] text-muted uppercase">Activity</h3>
          <ol className="flex flex-col gap-3 text-sm">
            <li className="flex gap-2.5">
              <span className="mt-[5px] size-2.5 shrink-0 rounded-full bg-[#17804A]" />
              <span>Inquiry received via {inquiry.source} form<br /><span className="text-xs text-muted">{inquiry.received}</span></span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-[5px] size-2.5 shrink-0 rounded-full bg-gold" />
              <span>Auto-reply sent on WhatsApp</span>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
