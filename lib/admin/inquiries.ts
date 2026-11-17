import "server-only";
import { and, count, desc, eq, gte, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { ieltsBatches, inquiries, inquiryEvents } from "@/lib/db/schema";

/* Queries for the admin inquiries console (Phase 3). */

export const PAGE_SIZE = 25;

export const SOURCES = ["Contact", "Eligibility", "IELTS", "Booking"] as const;
export const STATUSES = ["New", "Contacted", "In progress", "Closed"] as const;
export type InquiryStatus = (typeof STATUSES)[number];

export const CLOSED_REASONS = [
  "Enrolled / visa lodged",
  "Not eligible",
  "Not interested",
  "Couldn't reach them",
  "Chose another agent",
  "Duplicate",
  "Spam",
  "Other",
] as const;

/** Roles that can be assigned an enquiry */
const ASSIGNABLE_ROLES = ["super_admin", "admin", "consultant"];

const filterSchema = z.object({
  source: z.enum(SOURCES).optional().catch(undefined),
  status: z.enum(STATUSES).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  mine: z.literal("1").optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
  ref: z.string().trim().max(20).optional().catch(undefined),
});

export type InboxFilters = z.infer<typeof filterSchema>;

/** Parse ?source=&status=&q=&mine=&page=&ref= safely (unknown values are ignored). */
export function parseFilters(sp: Record<string, string | string[] | undefined>): InboxFilters {
  const flat = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  return filterSchema.parse(flat);
}

function whereFor(f: InboxFilters, currentUserId: string): SQL | undefined {
  const parts: SQL[] = [];
  if (f.source) parts.push(eq(inquiries.source, f.source));
  if (f.status) parts.push(eq(inquiries.status, f.status));
  if (f.mine) parts.push(eq(inquiries.assignedTo, currentUserId));
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, "\\$&")}%`;
    const conditions = [
      ilike(inquiries.name, like),
      ilike(inquiries.ref, like),
      ilike(inquiries.phone, like),
      ilike(inquiries.email, like),
      ilike(inquiries.service, like),
    ];
    // "0771234567" or "77 123" should also match the normalised +94771234567
    const digits = f.q.replace(/\D/g, "").replace(/^0/, "");
    if (digits.length >= 3) conditions.push(ilike(inquiries.phoneE164, `%${digits}%`));
    parts.push(or(...conditions)!);
  }
  return parts.length ? and(...parts) : undefined;
}

export async function listInquiries(f: InboxFilters, currentUserId: string) {
  const where = whereFor(f, currentUserId);
  const page = f.page ?? 1;
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: inquiries.id,
        ref: inquiries.ref,
        name: inquiries.name,
        source: inquiries.source,
        service: inquiries.service,
        method: inquiries.method,
        status: inquiries.status,
        createdAt: inquiries.createdAt,
        assignedName: user.name,
      })
      .from(inquiries)
      .leftJoin(user, eq(user.id, inquiries.assignedTo))
      .where(where)
      .orderBy(desc(inquiries.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(inquiries).where(where),
  ]);
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export type InboxRow = Awaited<ReturnType<typeof listInquiries>>["rows"][number];

/** Everything for the detail panel, or null if the reference doesn't exist. */
export async function getInquiryDetail(ref: string) {
  const [row] = await db
    .select({ inquiry: inquiries, assignedName: user.name, batchName: ieltsBatches.name })
    .from(inquiries)
    .leftJoin(user, eq(user.id, inquiries.assignedTo))
    .leftJoin(ieltsBatches, eq(ieltsBatches.id, inquiries.ieltsBatchId))
    .where(eq(inquiries.ref, ref))
    .limit(1);
  if (!row) return null;

  const [events, previous] = await Promise.all([
    db
      .select({
        id: inquiryEvents.id,
        type: inquiryEvents.type,
        body: inquiryEvents.body,
        fromStatus: inquiryEvents.fromStatus,
        toStatus: inquiryEvents.toStatus,
        createdAt: inquiryEvents.createdAt,
        actorName: user.name,
      })
      .from(inquiryEvents)
      .leftJoin(user, eq(user.id, inquiryEvents.actorId))
      .where(eq(inquiryEvents.inquiryId, row.inquiry.id))
      .orderBy(desc(inquiryEvents.createdAt)),
    // Earlier (or later) enquiries from the same phone number
    db
      .select({ ref: inquiries.ref, service: inquiries.service, status: inquiries.status, createdAt: inquiries.createdAt })
      .from(inquiries)
      .where(and(eq(inquiries.phoneE164, row.inquiry.phoneE164), ne(inquiries.id, row.inquiry.id)))
      .orderBy(desc(inquiries.createdAt))
      .limit(10),
  ]);

  return { ...row.inquiry, assignedName: row.assignedName, batchName: row.batchName, events, previous };
}

export type InquiryDetail = NonNullable<Awaited<ReturnType<typeof getInquiryDetail>>>;

/** Start of today in Sri Lanka, as a timestamptz */
const startOfTodayColombo = sql`date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo'`;

export async function inboxKpis() {
  const [[today], [awaiting], [inProgress], [reply]] = await Promise.all([
    db.select({ n: count() }).from(inquiries).where(gte(inquiries.createdAt, startOfTodayColombo)),
    db.select({ n: count() }).from(inquiries).where(eq(inquiries.status, "New")),
    db.select({ n: count() }).from(inquiries).where(eq(inquiries.status, "In progress")),
    db
      .select({
        hours: sql<string | null>`avg(extract(epoch from (${inquiries.firstContactedAt} - ${inquiries.createdAt})) / 3600)`,
      })
      .from(inquiries)
      .where(gte(inquiries.createdAt, sql`now() - interval '30 days'`)),
  ]);
  return {
    newToday: today.n,
    awaiting: awaiting.n,
    inProgress: inProgress.n,
    avgReplyHours: reply.hours == null ? null : Number(reply.hours),
  };
}

/** Staff an enquiry can be assigned to (active consultants, admins and super admins). */
export async function assignableStaff() {
  return db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(and(inArray(user.role, ASSIGNABLE_ROLES), or(eq(user.banned, false), sql`${user.banned} is null`)))
    .orderBy(user.name);
}

/** All rows matching the filters, for CSV export (no pagination). */
export async function exportInquiries(f: InboxFilters, currentUserId: string) {
  return db
    .select({ inquiry: inquiries, assignedName: user.name })
    .from(inquiries)
    .leftJoin(user, eq(user.id, inquiries.assignedTo))
    .where(whereFor(f, currentUserId))
    .orderBy(desc(inquiries.createdAt))
    .limit(50_000);
}
