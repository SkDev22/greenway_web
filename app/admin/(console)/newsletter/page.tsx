import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, ilike, type SQL } from "drizzle-orm";
import { SubscriberActions } from "@/components/admin/subscriber-actions";
import { adminControl, formatDateTime, PageHeader, StatCard } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { requirePermission } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";
import { can } from "@/lib/roles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Newsletter" };

const PAGE_SIZE = 50;
const STATUSES = ["active", "pending", "unsubscribed"] as const;
const LABEL = { active: "Subscribed", pending: "Not confirmed yet", unsubscribed: "Unsubscribed" } as const;
const VARIANT = { active: "mint", pending: "cream", unsubscribed: "neutral" } as const;

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const staff = await requirePermission("newsletter.view");
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as (typeof STATUSES)[number]) : undefined;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const canExport = can(staff.role, "newsletter.export");

  const where: SQL[] = [];
  if (status) where.push(eq(newsletterSubscribers.status, status));
  if (q) where.push(ilike(newsletterSubscribers.email, `%${q.replace(/[%_\\]/g, "\\$&")}%`));
  const filter = where.length ? and(...where) : undefined;

  const [rows, [{ total }], totals] = await Promise.all([
    db.select().from(newsletterSubscribers).where(filter).orderBy(desc(newsletterSubscribers.createdAt)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(newsletterSubscribers).where(filter),
    db.select({ status: newsletterSubscribers.status, n: count() }).from(newsletterSubscribers).groupBy(newsletterSubscribers.status),
  ]);
  const n = (s: (typeof STATUSES)[number]) => totals.find((t) => t.status === s)?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (changes: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ status, q: q || undefined, ...changes }).filter((e): e is [string, string] => Boolean(e[1])));
    return `/admin/newsletter${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Newsletter"
        description="People who signed up for visa updates in the website footer. They're only counted as subscribed after confirming from the email we send them."
        actions={canExport && <a href={`/admin/newsletter/export${status ? `?status=${status}` : ""}`} className={cn(adminControl, "inline-flex items-center font-semibold no-underline hover:bg-[#F3F0E8]")}>Export CSV</a>}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Subscribed" value={n("active")} hint="Confirmed, will receive emails" />
        <StatCard label="Not confirmed yet" value={n("pending")} hint="Waiting for them to press the email button" />
        <StatCard label="Unsubscribed" value={n("unsubscribed")} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E6E2D8] bg-white">
        <form className="flex flex-wrap items-center gap-2.5 border-b border-[#EEEAE0] p-3.5" action="/admin/newsletter">
          <div role="group" aria-label="Status" className="flex flex-wrap rounded-[10px] bg-[#F3F0E8] p-[3px]">
            {([undefined, ...STATUSES] as const).map((s) => (
              <Link key={s ?? "all"} href={href({ status: s, page: undefined })} aria-current={status === s ? "page" : undefined}
                className={cn("rounded-sm px-3 py-2 text-[13px] font-semibold no-underline", status === s ? "bg-white text-heading shadow-sm" : "text-muted hover:text-heading")}>
                {s ? LABEL[s] : "All"}
              </Link>
            ))}
          </div>
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="nl-q" className="sr-only">Search by email</label>
          <input id="nl-q" name="q" type="search" defaultValue={q} placeholder="Search by email…" className={cn(adminControl, "min-w-0 flex-[1_1_220px]")} />
        </form>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="bg-[#FBFAF6] text-left text-xs tracking-[.06em] text-muted uppercase">
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Signed up</th>
                <th scope="col" className="px-4 py-3">Confirmed</th>
                {canExport && <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#EEEAE0]">
                  <td className="px-4 py-3 font-semibold break-all text-heading">{r.email}</td>
                  <td className="px-4 py-3"><Badge variant={VARIANT[r.status]}>{LABEL[r.status]}</Badge></td>
                  <td className="px-4 py-3 text-muted">{formatDateTime(r.createdAt)}</td>
                  <td className="px-4 py-3 text-muted">{r.status === "unsubscribed" ? `Left ${formatDateTime(r.unsubscribedAt)}` : formatDateTime(r.confirmedAt)}</td>
                  {canExport && <td className="px-4 py-3 text-right"><SubscriberActions id={r.id} email={r.email} /></td>}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-muted">{q || status ? "No subscribers match." : "No sign-ups yet. They appear here when someone subscribes in the website footer."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[#EEEAE0] px-4 py-3 text-[13px] text-muted">
          <span>{total} {total === 1 ? "person" : "people"}</span>
          <span className="flex gap-3">
            {page > 1 && <Link href={href({ page: String(page - 1) })}>Previous</Link>}
            {page < pages && <Link href={href({ page: String(page + 1) })}>Next</Link>}
          </span>
        </div>
      </div>

      <p className="text-[13px] text-muted">
        Sending newsletters: export the <strong>Subscribed</strong> list and import it into your email tool (e.g. Resend Broadcasts). Every newsletter must include an unsubscribe link.
      </p>
    </>
  );
}
