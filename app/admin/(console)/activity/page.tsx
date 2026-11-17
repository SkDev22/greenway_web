import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, PageHeader } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { auditLog } from "@/lib/db/schema";
import { can } from "@/lib/roles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Activity log" };

const PAGE_SIZE = 50;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ page?: string; view?: string }> }) {
  const staff = await requirePermission("activity.view");
  const sp = await searchParams;
  const canSecurity = can(staff.role, "activity.security");
  const view = canSecurity && sp.view === "security" ? "security" : "changes";
  const page = Math.max(1, Number(sp.page) || 1);

  const where = eq(auditLog.security, view === "security");
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ id: auditLog.id, summary: auditLog.summary, action: auditLog.action, createdAt: auditLog.createdAt, details: auditLog.details, actorName: user.name })
      .from(auditLog)
      .leftJoin(user, eq(user.id, auditLog.actorId))
      .where(where)
      .orderBy(desc(auditLog.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(auditLog).where(where),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => `/admin/activity?${new URLSearchParams({ ...(view === "security" ? { view } : {}), page: String(p) })}`;

  return (
    <>
      <PageHeader title="Activity log" description="Who changed what, and when. Times are Sri Lanka time." />

      {canSecurity && (
        <div role="tablist" aria-label="Log type" className="flex w-fit rounded-[10px] bg-[#EDEAE2] p-[3px]">
          {(["changes", "security"] as const).map((v) => (
            <Link key={v} role="tab" aria-selected={view === v} href={v === "security" ? "/admin/activity?view=security" : "/admin/activity"}
              className={cn("rounded-[8px] px-3.5 py-2 text-[13px] font-semibold no-underline", view === v ? "bg-white text-heading shadow-sm" : "text-muted hover:text-heading")}>
              {v === "changes" ? "Changes" : "Sign-ins & security"}
            </Link>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E6E2D8] bg-white">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">Nothing recorded yet.</p>
        ) : (
          <ol className="divide-y divide-[#EEEAE0]">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <span className="min-w-0">
                  <strong className="text-heading">{r.actorName ?? (r.action.startsWith("auth.") ? "Unknown" : "System")}</strong>{" "}
                  <span className="text-ink">{r.summary}</span>
                  {view === "security" && typeof r.details?.ip === "string" && <span className="block text-[12px] text-muted">IP {r.details.ip}</span>}
                </span>
                <span className="flex items-center gap-2 text-[13px] whitespace-nowrap text-muted">
                  {r.action === "auth.sign_in_failed" && <Badge variant="error">Failed</Badge>}
                  {formatDateTime(r.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        )}
        <div className="flex items-center justify-between border-t border-[#EEEAE0] px-5 py-3 text-[13px] text-muted">
          <span>Page {page} of {pages} · {total} entries</span>
          <span className="flex gap-3">
            {page > 1 && <Link href={href(page - 1)}>Newer</Link>}
            {page < pages && <Link href={href(page + 1)}>Older</Link>}
          </span>
        </div>
      </div>
    </>
  );
}
