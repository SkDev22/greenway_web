import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gt, lt, lte, sql } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, Notice, PageHeader, Panel, StatCard } from "@/components/admin/ui";
import { inboxKpis } from "@/lib/admin/inquiries";
import { requirePermission } from "@/lib/auth-guard";
import { loadContentState } from "@/lib/cms";
import { db } from "@/lib/db";
import { faqs, inquiries, promotions, teamMembers, testimonials } from "@/lib/db/schema";
import { formatDay, todayInColombo } from "@/lib/ielts";
import { can } from "@/lib/roles";
import { announceableClosures, getIeltsOverview, getUpcomingClosures } from "@/lib/settings";
import { formsPaused } from "@/lib/system";

export const metadata: Metadata = { title: "Dashboard" };

/*
 * Dashboard (docs/BACKEND-PLAN.md §4.2): key numbers, "Needs attention", the next IELTS batch,
 * the latest enquiries, and a summary of website content. Each part shows only to roles that can
 * act on it (content editors never see enquiry data).
 */

const statusVariant = { New: "info", Contacted: "cream", "In progress": "mint", Closed: "neutral" } as const;

type Attention = { text: string; href: string; tone: "warning" | "info" };

/** "2027-01-12" + 7 days → "2027-01-19" */
function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatHours(h: number | null) {
  if (h == null) return "—";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${h.toFixed(h < 10 ? 1 : 0)} h`;
  return `${Math.round(h / 24)} days`;
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requirePermission("dashboard.view");
  const { denied } = await searchParams;
  const firstName = staff.name.split(" ")[0];

  const showInquiries = can(staff.role, "inquiries.view");
  const showIelts = can(staff.role, "ielts.manage") || can(staff.role, "ielts.registrations");
  const showContent = can(staff.role, "content.manage");
  const today = todayInColombo();

  const [paused, kpis, staleNew, recent, ielts, content] = await Promise.all([
    formsPaused(),
    showInquiries ? inboxKpis() : null,
    showInquiries
      ? db.select({ n: count() }).from(inquiries).where(and(eq(inquiries.status, "New"), lt(inquiries.createdAt, sql`now() - interval '24 hours'`))).then(([r]) => r.n)
      : 0,
    showInquiries
      ? db
          .select({ ref: inquiries.ref, name: inquiries.name, source: inquiries.source, service: inquiries.service, status: inquiries.status, createdAt: inquiries.createdAt })
          .from(inquiries)
          .orderBy(desc(inquiries.createdAt))
          .limit(10)
      : [],
    showIelts ? getIeltsOverview() : null,
    showContent
      ? Promise.all([
          db.select({ name: promotions.name, kind: promotions.kind, endsAt: promotions.endsAt }).from(promotions).where(and(eq(promotions.enabled, true), gt(promotions.endsAt, sql`now()`), lte(promotions.endsAt, sql`now() + interval '3 days'`))),
          db.select({ n: count() }).from(promotions).where(and(eq(promotions.enabled, true), sql`(${promotions.startsAt} is null or ${promotions.startsAt} <= now())`, sql`(${promotions.endsAt} is null or ${promotions.endsAt} > now())`)),
          db.select({ n: count() }).from(testimonials).where(eq(testimonials.published, true)),
          db.select({ n: count() }).from(teamMembers).where(eq(teamMembers.visible, true)),
          db.select({ n: count() }).from(faqs).where(eq(faqs.visible, true)),
          db.select({ n: count() }).from(faqs),
          loadContentState(),
          getUpcomingClosures(),
        ]).then(([expiring, [live], [pub], [team], [faqVisible], [faqTotal], state, closures]) => ({
          expiring,
          livePromotions: live.n,
          testimonials: pub.n,
          team: team.n,
          // Built-in FAQs show until staff add, import or delete one
          faqs: faqTotal.n === 0 && !state.faqs ? "Built-in" : String(faqVisible.n),
          noPromotions: live.n === 0 && state.promotions,
          closures: announceableClosures(closures, 14),
        }))
      : null,
  ]);

  /* ---------- Needs attention ---------- */
  const attention: Attention[] = [];
  if (paused) attention.push({ text: "Maintenance mode is on: public forms are paused.", href: can(staff.role, "system.manage") ? "/admin/system" : "/admin", tone: "warning" });
  if (staleNew > 0) {
    attention.push({ text: `${staleNew} ${staleNew === 1 ? "enquiry has" : "enquiries have"} been New for more than 24 hours.`, href: "/admin/inquiries?status=New", tone: "warning" });
  }
  if (ielts) {
    const soon = ielts.upcoming.filter((b) => b.startsOn <= addDays(today, 7) && b.seatsLeft > 0);
    for (const b of soon) {
      attention.push({ text: `“${b.name}” starts ${formatDay(b.startsOn)} with ${b.seatsLeft} ${b.seatsLeft === 1 ? "seat" : "seats"} still open.`, href: "/admin/ielts", tone: "info" });
    }
    if (ielts.upcoming.length === 0) attention.push({ text: "No upcoming IELTS batch is open. The website says “New batches announced soon”.", href: "/admin/ielts", tone: "info" });
  }
  if (content) {
    for (const p of content.expiring) {
      attention.push({ text: `The ${p.kind} “${p.name}” ends ${formatDateTime(p.endsAt)}.`, href: "/admin/promotions", tone: "info" });
    }
  }

  return (
    <>
      <PageHeader title={`Hello, ${firstName}`} description="Here's what's happening at Greenway Visa Center." />

      {denied && <Notice tone="warning">You don&apos;t have access to that page. Ask an admin if you need it.</Notice>}

      {kpis && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="New today" value={kpis.newToday} />
          <StatCard label="Awaiting first reply" value={kpis.awaiting} hint="Status: New" />
          <StatCard label="In progress" value={kpis.inProgress} />
          <StatCard label="Average first reply" value={formatHours(kpis.avgReplyHours)} hint="Last 30 days" />
        </div>
      )}

      <Panel title="Needs attention">
        {attention.length === 0 ? (
          <p className="text-sm text-muted">Nothing needs attention right now.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {attention.map((a) => (
              <li key={a.text}>
                <Link href={a.href} className="no-underline">
                  <Notice tone={a.tone} className="hover:brightness-[.98]">{a.text}</Notice>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        {ielts && (
          <Panel title="Next IELTS batch">
            {ielts.next ? (
              <div className="flex flex-col gap-1 text-sm">
                <strong className="text-base text-heading">{ielts.next.name}</strong>
                <span className="text-muted">Starts {formatDay(ielts.next.startsOn)} · {ielts.next.schedule} · {ielts.next.mode}</span>
                <span className="text-muted">{ielts.next.seatsLeft} {ielts.next.seatsLeft === 1 ? "seat" : "seats"} left</span>
              </div>
            ) : (
              <p className="text-sm text-muted">{ielts.upcoming.length > 0 ? "All upcoming batches are full." : "No upcoming batch is open."}</p>
            )}
            <Link href="/admin/ielts" className="mt-3 inline-block text-sm font-semibold">Manage IELTS batches</Link>
          </Panel>
        )}

        {content && (
          <Panel title="Website content">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted">Live promotions</dt>
              <dd className="font-semibold text-heading">{content.noPromotions ? "None" : content.livePromotions || "Built-in popup"}</dd>
              <dt className="text-muted">Published testimonials</dt>
              <dd className="font-semibold text-heading">{content.testimonials || "None (section hidden)"}</dd>
              <dt className="text-muted">Team members shown</dt>
              <dd className="font-semibold text-heading">{content.team || "None (section hidden)"}</dd>
              <dt className="text-muted">Home page FAQs</dt>
              <dd className="font-semibold text-heading">{content.faqs === "0" ? "None (section hidden)" : content.faqs}</dd>
              <dt className="text-muted">Upcoming closures</dt>
              <dd className="font-semibold text-heading">
                {content.closures.length === 0 ? "None in the next 2 weeks" : content.closures.map((c) => `${formatDay(c.startsOn, { weekday: true, year: false })}: ${c.message}`).join(" · ")}
              </dd>
            </dl>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
              <Link href="/admin/promotions">Promotions</Link>
              <Link href="/admin/content">Website content</Link>
              {can(staff.role, "settings.manage") && <Link href="/admin/settings">Site settings</Link>}
            </div>
          </Panel>
        )}
      </div>

      {showInquiries && (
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
      )}
    </>
  );
}
