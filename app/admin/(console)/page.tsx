import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq, gte, sql } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, Notice, PageHeader, Panel, StatCard } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { inquiries } from "@/lib/db/schema";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "Dashboard" };

/** Start of today in Sri Lanka, as a timestamptz */
const startOfTodayColombo = sql`date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo'`;

const statusVariant = { New: "info", Contacted: "cream", "In progress": "mint", Closed: "neutral" } as const;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requirePermission("dashboard.view");
  const { denied } = await searchParams;
  const firstName = staff.name.split(" ")[0];

  const showInquiries = can(staff.role, "inquiries.view");

  const [stats, recent] = showInquiries
    ? await Promise.all([
        Promise.all([
          db.select({ n: count() }).from(inquiries).where(gte(inquiries.createdAt, startOfTodayColombo)),
          db.select({ n: count() }).from(inquiries).where(eq(inquiries.status, "New")),
          db.select({ n: count() }).from(inquiries).where(gte(inquiries.createdAt, sql`now() - interval '7 days'`)),
          db.select({ n: count() }).from(inquiries),
        ]).then(([[a], [b], [c], [d]]) => ({ today: a.n, awaiting: b.n, week: c.n, total: d.n })),
        db
          .select({ ref: inquiries.ref, name: inquiries.name, source: inquiries.source, service: inquiries.service, status: inquiries.status, createdAt: inquiries.createdAt })
          .from(inquiries)
          .orderBy(desc(inquiries.createdAt))
          .limit(6),
      ])
    : [null, []];

  return (
    <>
      <PageHeader title={`Hello, ${firstName}`} description="Here's what's happening at Greenway Visa Center." />

      {denied && <Notice tone="warning">You don&apos;t have access to that page. Ask an admin if you need it.</Notice>}

      {stats && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="New today" value={stats.today} />
          <StatCard label="Awaiting first reply" value={stats.awaiting} hint="Status: New" />
          <StatCard label="Last 7 days" value={stats.week} />
          <StatCard label="All enquiries" value={stats.total} />
        </div>
      )}

      {showInquiries ? (
        <Panel title="Latest enquiries">
          {recent.length === 0 ? (
            <p className="text-sm text-muted">No enquiries yet. They appear here as soon as someone sends the contact form or eligibility check.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-[#EEEAE0]">
              {recent.map((r) => (
                <li key={r.ref}>
                  <Link href={`/admin/inquiries?ref=${r.ref}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-ink no-underline hover:text-ink">
                    <span className="min-w-0">
                      <strong className="block text-heading">{r.name}</strong>
                      <span className="text-[13px] text-muted">{r.ref} · {r.source} · {r.service}</span>
                    </span>
                    <span className="flex items-center gap-3 text-[13px] text-muted">
                      {formatDateTime(r.createdAt)}
                      <Badge variant={statusVariant[r.status]}>{r.status}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : (
        <Panel title="Website content">
          <p className="text-sm text-muted">
            Content tools (IELTS batches, the popup, testimonials, team, FAQs and site settings) are being added to the console next. They&apos;ll appear in the menu as they&apos;re ready.
          </p>
        </Panel>
      )}
    </>
  );
}
