import "server-only";
import { and, eq, lt, notInArray, sql } from "drizzle-orm";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { rateLimit, session, verification } from "@/lib/db/auth-schema";
import { auditLog, inquiries, media, newsletterSubscribers, promotions, rateLimits, teamMembers, testimonials } from "@/lib/db/schema";
import { loadSystemFresh } from "@/lib/system";

/*
 * Daily clean-up (docs/BACKEND-PLAN.md, Phase 8). Runs from the daily cron job
 * (/api/cron/daily) and from Admin → System → "Run clean-up now".
 *
 * What it deletes (the Privacy Policy describes the same rules):
 *   - Closed enquiries not updated for N years (Admin → System → retention period, default 3)
 *   - Newsletter sign-ups never confirmed after 30 days; unsubscribed addresses after 1 year
 *   - Activity log entries older than 1 year
 *   - Expired staff sessions and login tokens; rate-limit counters older than 1 day
 *   - Uploaded images no longer used anywhere (older than 1 day)
 */

export type CleanupReport = {
  closedEnquiries: number;
  pendingSubscribers: number;
  unsubscribedSubscribers: number;
  activityEntries: number;
  expiredSessions: number;
  rateLimitRows: number;
  unusedImages: number;
  retentionYears: number;
};

export async function runCleanup(trigger: { actorId: string | null; via: "cron" | "manual" }): Promise<CleanupReport> {
  const { retentionYears } = await loadSystemFresh();
  const years = sql.raw(String(retentionYears)); // integer from a validated schema

  const closedEnquiries = await db
    .delete(inquiries)
    .where(and(eq(inquiries.status, "Closed"), lt(inquiries.updatedAt, sql`now() - make_interval(years => ${years})`)))
    .returning({ id: inquiries.id });

  const pendingSubscribers = await db
    .delete(newsletterSubscribers)
    .where(and(eq(newsletterSubscribers.status, "pending"), lt(newsletterSubscribers.createdAt, sql`now() - interval '30 days'`)))
    .returning({ id: newsletterSubscribers.id });
  const unsubscribedSubscribers = await db
    .delete(newsletterSubscribers)
    .where(and(eq(newsletterSubscribers.status, "unsubscribed"), lt(newsletterSubscribers.unsubscribedAt, sql`now() - interval '1 year'`)))
    .returning({ id: newsletterSubscribers.id });

  const activityEntries = await db.delete(auditLog).where(lt(auditLog.createdAt, sql`now() - interval '1 year'`)).returning({ id: auditLog.id });

  const expiredSessions = await db.delete(session).where(lt(session.expiresAt, sql`now()`)).returning({ id: session.id });
  await db.delete(verification).where(lt(verification.expiresAt, sql`now()`));
  const rateLimitRows = await db.delete(rateLimits).where(lt(rateLimits.windowStart, sql`now() - interval '1 day'`)).returning({ key: rateLimits.key });
  await db.delete(rateLimit).where(lt(rateLimit.lastRequest, Date.now() - 86_400_000));

  // Images not referenced by any testimonial, team member or popup
  const used = await Promise.all([
    db.select({ id: sql<string>`${testimonials.photo}->>'id'` }).from(testimonials),
    db.select({ id: sql<string>`${teamMembers.photo}->>'id'` }).from(teamMembers),
    db.select({ id: sql<string>`${promotions.content}->'image'->>'id'` }).from(promotions),
  ]);
  const usedIds = used.flat().map((r) => r.id).filter((id): id is string => Boolean(id));
  const unusedImages = await db
    .delete(media)
    .where(and(lt(media.createdAt, sql`now() - interval '1 day'`), usedIds.length ? notInArray(media.id, usedIds) : undefined))
    .returning({ id: media.id });

  const report: CleanupReport = {
    closedEnquiries: closedEnquiries.length,
    pendingSubscribers: pendingSubscribers.length,
    unsubscribedSubscribers: unsubscribedSubscribers.length,
    activityEntries: activityEntries.length,
    expiredSessions: expiredSessions.length,
    rateLimitRows: rateLimitRows.length,
    unusedImages: unusedImages.length,
    retentionYears,
  };

  await logActivity({
    actorId: trigger.actorId,
    action: "system.cleanup",
    summary: `${trigger.via === "cron" ? "Daily" : "Manual"} clean-up: ${report.closedEnquiries} closed enquiries, ${report.pendingSubscribers + report.unsubscribedSubscribers} newsletter sign-ups, ${report.unusedImages} unused images deleted`,
    details: report,
  });
  return report;
}
