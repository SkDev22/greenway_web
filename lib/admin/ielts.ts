import "server-only";
import { and, asc, count, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ieltsBatches, inquiries } from "@/lib/db/schema";
import { todayInColombo } from "@/lib/ielts";

/*
 * Queries for Admin → IELTS.
 * interested = asked about a batch on the website (uses no seat)
 * registered = enrolled by staff (uses a seat)  ·  cancelled = no longer coming
 */

export type BatchStatus = "Open" | "Full" | "Started" | "Closed";

export async function listBatches() {
  const today = todayInColombo();
  const [batches, counts] = await Promise.all([
    // Upcoming first (soonest first), then past batches (most recent first)
    db
      .select()
      .from(ieltsBatches)
      .orderBy(sql`case when ${ieltsBatches.startsOn} >= ${today} then 0 else 1 end`, sql`case when ${ieltsBatches.startsOn} >= ${today} then ${ieltsBatches.startsOn} end asc`, desc(ieltsBatches.startsOn))
      .limit(100),
    db
      .select({ batchId: inquiries.ieltsBatchId, status: inquiries.ieltsRegistration, n: count() })
      .from(inquiries)
      .where(isNotNull(inquiries.ieltsBatchId))
      .groupBy(inquiries.ieltsBatchId, inquiries.ieltsRegistration),
  ]);

  return batches.map((b) => {
    const forBatch = counts.filter((c) => c.batchId === b.id);
    const registered = forBatch.find((c) => c.status === "registered")?.n ?? 0;
    const interested = forBatch.find((c) => c.status === "interested")?.n ?? 0;
    const status: BatchStatus = !b.registrationOpen ? "Closed" : b.startsOn < today ? "Started" : registered >= b.seats ? "Full" : "Open";
    return { ...b, registered, interested, seatsLeft: Math.max(0, b.seats - registered), status };
  });
}

export type AdminBatch = Awaited<ReturnType<typeof listBatches>>[number];

/** Everyone linked to a batch, with their status (consultants and admins only: personal data). */
export async function listRegistrations() {
  return db
    .select({
      id: inquiries.id,
      ref: inquiries.ref,
      name: inquiries.name,
      phone: inquiries.phone,
      batchId: inquiries.ieltsBatchId,
      registration: inquiries.ieltsRegistration,
      createdAt: inquiries.createdAt,
    })
    .from(inquiries)
    .where(isNotNull(inquiries.ieltsBatchId))
    .orderBy(asc(inquiries.createdAt));
}

export type Registration = Awaited<ReturnType<typeof listRegistrations>>[number];

/** Registered students in a batch (optionally not counting one enquiry, e.g. when re-registering it). */
export async function registeredCount(batchId: string, exceptInquiryId?: string) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(inquiries)
    .where(
      and(
        eq(inquiries.ieltsBatchId, batchId),
        eq(inquiries.ieltsRegistration, "registered"),
        exceptInquiryId ? ne(inquiries.id, exceptInquiryId) : undefined,
      ),
    );
  return n;
}

export async function getBatch(id: string) {
  const [b] = await db.select().from(ieltsBatches).where(eq(ieltsBatches.id, id)).limit(1);
  return b ?? null;
}
