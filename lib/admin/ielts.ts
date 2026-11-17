import "server-only";
import { asc, count, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ieltsBatches, inquiries } from "@/lib/db/schema";
import { todayInColombo } from "@/lib/ielts";

/* Queries for Admin → IELTS. */

export type BatchStatus = "Open" | "Full" | "Started" | "Closed";

export async function listBatches() {
  const [batches, counts] = await Promise.all([
    // Upcoming first (soonest first), then past batches (most recent first)
    db
      .select()
      .from(ieltsBatches)
      .orderBy(sql`case when ${ieltsBatches.startsOn} >= ${todayInColombo()} then 0 else 1 end`, sql`case when ${ieltsBatches.startsOn} >= ${todayInColombo()} then ${ieltsBatches.startsOn} end asc`, desc(ieltsBatches.startsOn))
      .limit(100),
    db
      .select({ batchId: inquiries.ieltsBatchId, status: inquiries.ieltsRegistration, n: count() })
      .from(inquiries)
      .where(isNotNull(inquiries.ieltsBatchId))
      .groupBy(inquiries.ieltsBatchId, inquiries.ieltsRegistration),
  ]);

  const today = todayInColombo();
  return batches.map((b) => {
    const forBatch = counts.filter((c) => c.batchId === b.id);
    const confirmed = forBatch.find((c) => c.status === "confirmed")?.n ?? 0;
    const requested = forBatch.find((c) => c.status === "requested")?.n ?? 0;
    const status: BatchStatus = !b.registrationOpen ? "Closed" : b.startsOn < today ? "Started" : confirmed >= b.seats ? "Full" : "Open";
    return { ...b, confirmed, requested, seatsLeft: Math.max(0, b.seats - confirmed), status };
  });
}

export type AdminBatch = Awaited<ReturnType<typeof listBatches>>[number];

/** Everyone who asked for a seat, per batch (consultants and admins only: contains personal data). */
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

export async function confirmedCount(batchId: string) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(inquiries)
    .where(sql`${inquiries.ieltsBatchId} = ${batchId} and ${inquiries.ieltsRegistration} = 'confirmed'`);
  return n;
}

export async function getBatch(id: string) {
  const [b] = await db.select().from(ieltsBatches).where(eq(ieltsBatches.id, id)).limit(1);
  return b ?? null;
}
