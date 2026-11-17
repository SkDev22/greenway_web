"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { CLOSED_REASONS, STATUSES } from "@/lib/admin/inquiries";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { inquiries, inquiryEvents } from "@/lib/db/schema";

/*
 * Inquiry console actions. Each one checks permissions itself (assertPermission),
 * records a timeline event, and refreshes the inbox and dashboard.
 */

export type InquiryActionResult = { ok: true } | { ok: false; error: string };

async function run(permission: "inquiries.view" | "inquiries.delete", fn: (actor: StaffUser) => Promise<InquiryActionResult>) {
  try {
    const actor = await assertPermission(permission);
    const result = await fn(actor);
    revalidatePath("/admin/inquiries");
    revalidatePath("/admin");
    return result;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message } as const;
    if (e instanceof z.ZodError) return { ok: false, error: "Something in the request wasn't valid." } as const;
    console.error("[inquiries]", e);
    return { ok: false, error: "Something went wrong. Please try again." } as const;
  }
}

async function load(id: string) {
  const [row] = await db
    .select({ id: inquiries.id, ref: inquiries.ref, name: inquiries.name, status: inquiries.status, assignedTo: inquiries.assignedTo })
    .from(inquiries)
    .where(eq(inquiries.id, id))
    .limit(1);
  if (!row) throw new ForbiddenError("This enquiry no longer exists.");
  return row;
}

/* ---------- Status ---------- */

const statusSchema = z.object({
  id: z.uuid(),
  status: z.enum(STATUSES),
  closedReason: z.enum(CLOSED_REASONS).optional(),
});

export async function updateStatus(input: z.input<typeof statusSchema>): Promise<InquiryActionResult> {
  return run("inquiries.view", async (actor) => {
    const { id, status, closedReason } = statusSchema.parse(input);
    if (status === "Closed" && !closedReason) return { ok: false, error: "Choose why this enquiry is closed." };
    const current = await load(id);
    if (current.status === status && status !== "Closed") return { ok: true };

    const now = new Date();
    await db.batch([
      db
        .update(inquiries)
        .set({ status, closedReason: status === "Closed" ? closedReason : null })
        .where(eq(inquiries.id, id)),
      // The first time an enquiry leaves "New" counts as the first reply (for "average reply time")
      db
        .update(inquiries)
        .set({ firstContactedAt: now })
        .where(and(eq(inquiries.id, id), isNull(inquiries.firstContactedAt), status === "New" ? sql`false` : sql`true`)),
      db.insert(inquiryEvents).values({
        inquiryId: id,
        type: "status",
        fromStatus: current.status,
        toStatus: status,
        body: status === "Closed" ? closedReason : null,
        actorId: actor.id,
      }),
    ]);
    await logActivity({
      actorId: actor.id,
      action: "inquiry.status",
      summary: `Marked ${current.ref} (${current.name}) as ${status}${status === "Closed" ? `: ${closedReason}` : ""}`,
      entityType: "inquiry",
      entityId: id,
      details: { from: current.status, to: status, closedReason },
    });
    return { ok: true };
  });
}

/* ---------- Assign ---------- */

const assignSchema = z.object({ id: z.uuid(), userId: z.string().min(1).nullable() });

export async function assignInquiry(input: z.input<typeof assignSchema>): Promise<InquiryActionResult> {
  return run("inquiries.view", async (actor) => {
    const { id, userId } = assignSchema.parse(input);
    const current = await load(id);
    if (current.assignedTo === userId) return { ok: true };

    let assigneeName: string | null = null;
    if (userId) {
      const [assignee] = await db
        .select({ name: user.name, role: user.role, banned: user.banned })
        .from(user)
        .where(and(eq(user.id, userId), inArray(user.role, ["super_admin", "admin", "consultant"])))
        .limit(1);
      if (!assignee || assignee.banned) return { ok: false, error: "That staff member can't be assigned enquiries." };
      assigneeName = assignee.name;
    }

    await db.batch([
      db.update(inquiries).set({ assignedTo: userId }).where(eq(inquiries.id, id)),
      db.insert(inquiryEvents).values({ inquiryId: id, type: "assigned", body: assigneeName, actorId: actor.id }),
    ]);
    await logActivity({
      actorId: actor.id,
      action: "inquiry.assign",
      summary: assigneeName ? `Assigned ${current.ref} (${current.name}) to ${assigneeName}` : `Unassigned ${current.ref} (${current.name})`,
      entityType: "inquiry",
      entityId: id,
    });
    return { ok: true };
  });
}

/* ---------- Notes ---------- */

const noteSchema = z.object({ id: z.uuid(), body: z.string().trim().min(1).max(4000) });

export async function addNote(input: z.input<typeof noteSchema>): Promise<InquiryActionResult> {
  return run("inquiries.view", async (actor) => {
    const parsed = noteSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Write a note first (up to 4,000 characters)." };
    await load(parsed.data.id);
    // Notes live on the enquiry's timeline; they're not copied to the activity log.
    await db.insert(inquiryEvents).values({ inquiryId: parsed.data.id, type: "note", body: parsed.data.body, actorId: actor.id });
    return { ok: true };
  });
}

/* ---------- Delete (privacy requests) ---------- */

export async function deleteInquiry(input: { id: string }): Promise<InquiryActionResult> {
  return run("inquiries.delete", async (actor) => {
    const id = z.uuid().parse(input.id);
    const current = await load(id);
    await db.delete(inquiries).where(eq(inquiries.id, id)); // timeline rows cascade
    // Keep a record that it happened, without the personal details
    await logActivity({ actorId: actor.id, action: "inquiry.delete", summary: `Deleted enquiry ${current.ref}`, entityType: "inquiry", entityId: id });
    return { ok: true };
  });
}
