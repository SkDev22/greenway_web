"use server";

import { revalidatePath } from "next/cache";
import { count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getBatch, registeredCount } from "@/lib/admin/ielts";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { ieltsBatches, inquiries, inquiryEvents } from "@/lib/db/schema";
import { IELTS_MODES } from "@/lib/ielts";
import { isLkPhone, toE164 } from "@/lib/phone";
import type { Permission } from "@/lib/roles";
import { refreshPublicSite } from "@/lib/settings/refresh";

/* Admin → IELTS. Saving refreshes the home page, popup, IELTS page and contact form immediately. */

export type IeltsResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function run(permission: Permission, fn: (actor: StaffUser) => Promise<IeltsResult>): Promise<IeltsResult> {
  try {
    const actor = await assertPermission(permission);
    const result = await fn(actor);
    if (result.ok) {
      refreshPublicSite("ielts");
      revalidatePath("/admin/ielts");
      revalidatePath("/admin/inquiries");
    }
    return result;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[ielts]", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");

const batchSchema = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(3, "Give the batch a name, e.g. January weekday batch").max(80),
    startsOn: isoDate,
    endsOn: z.union([z.literal(""), isoDate]).optional(),
    schedule: z.string().trim().min(3, "e.g. Mon–Wed, 6–8 PM").max(80),
    mode: z.enum(IELTS_MODES),
    seats: z.coerce.number().int().min(1, "At least 1 seat").max(500),
    feeLkr: z.union([z.literal(""), z.coerce.number().int().min(0).max(10_000_000)]).optional(),
    showFee: z.boolean(),
    registrationOpen: z.boolean(),
  })
  .refine((b) => !b.endsOn || b.endsOn >= b.startsOn, { message: "The end date can't be before the start date", path: ["endsOn"] })
  .refine((b) => !b.showFee || (b.feeLkr !== "" && b.feeLkr !== undefined), { message: "Enter the fee, or untick “Show fee”", path: ["feeLkr"] });

export type BatchInput = z.input<typeof batchSchema>;

export async function saveBatch(input: BatchInput): Promise<IeltsResult> {
  return run("ielts.manage", async (actor) => {
    const parsed = batchSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
    }
    const { id, ...d } = parsed.data;
    const values = {
      name: d.name,
      startsOn: d.startsOn,
      endsOn: d.endsOn || null,
      schedule: d.schedule,
      mode: d.mode,
      seats: d.seats,
      feeLkr: d.feeLkr === "" || d.feeLkr === undefined ? null : d.feeLkr,
      showFee: d.showFee,
      registrationOpen: d.registrationOpen,
    };

    if (id) {
      const existing = await getBatch(id);
      if (!existing) return { ok: false, error: "This batch no longer exists." };
      const registered = await registeredCount(id);
      if (values.seats < registered) {
        return { ok: false, error: "Too few seats.", fieldErrors: { seats: `${registered} students are already registered` } };
      }
      await db.update(ieltsBatches).set(values).where(eq(ieltsBatches.id, id));
      await logActivity({ actorId: actor.id, action: "ielts.batch_update", summary: `Updated IELTS batch “${values.name}”`, entityType: "ielts_batch", entityId: id });
    } else {
      const [row] = await db.insert(ieltsBatches).values(values).returning({ id: ieltsBatches.id });
      await logActivity({ actorId: actor.id, action: "ielts.batch_create", summary: `Added IELTS batch “${values.name}” starting ${values.startsOn}`, entityType: "ielts_batch", entityId: row.id });
    }
    return { ok: true };
  });
}

export async function deleteBatch(id: string): Promise<IeltsResult> {
  return run("ielts.manage", async (actor) => {
    const batch = await getBatch(z.uuid().parse(id));
    if (!batch) return { ok: true };
    const [{ n }] = await db.select({ n: count() }).from(inquiries).where(eq(inquiries.ieltsBatchId, batch.id));
    if (n > 0) return { ok: false, error: `${n} ${n === 1 ? "person has" : "people have"} registered for this batch. Close registration instead of deleting it.` };
    await db.delete(ieltsBatches).where(eq(ieltsBatches.id, batch.id));
    await logActivity({ actorId: actor.id, action: "ielts.batch_delete", summary: `Deleted IELTS batch “${batch.name}”`, entityType: "ielts_batch", entityId: batch.id });
    return { ok: true };
  });
}


/* ---------- Interested / registered / cancelled ---------- */

const STATUS_TEXT = {
  interested: "marked as interested in",
  registered: "registered them in",
  cancelled: "cancelled their place in",
} as const;

const placementSchema = z.object({
  inquiryId: z.uuid(),
  /** null = remove from any batch */
  batchId: z.uuid().nullable(),
  status: z.enum(["interested", "registered", "cancelled"]),
});

/**
 * Put an enquiry in a batch (or take it out) with a status. Used by Admin → IELTS and the
 * enquiry panel. Only "registered" uses a seat, and it's refused when the batch is full.
 */
export async function setPlacement(input: z.input<typeof placementSchema>): Promise<IeltsResult> {
  return run("ielts.registrations", async (actor) => {
    const { inquiryId, batchId, status } = placementSchema.parse(input);
    const [inq] = await db
      .select({ id: inquiries.id, ref: inquiries.ref, name: inquiries.name, batchId: inquiries.ieltsBatchId, current: inquiries.ieltsRegistration })
      .from(inquiries)
      .where(eq(inquiries.id, inquiryId))
      .limit(1);
    if (!inq) return { ok: false, error: "This enquiry no longer exists." };

    if (!batchId) {
      if (!inq.batchId) return { ok: true };
      const old = await getBatch(inq.batchId);
      await db.batch([
        db.update(inquiries).set({ ieltsBatchId: null, ieltsRegistration: null }).where(eq(inquiries.id, inq.id)),
        db.insert(inquiryEvents).values({ inquiryId: inq.id, type: "ielts", body: `removed them from “${old?.name ?? "the batch"}”`, actorId: actor.id }),
      ]);
      await logActivity({ actorId: actor.id, action: "ielts.remove", summary: `Removed ${inq.name} (${inq.ref}) from IELTS batch “${old?.name ?? "?"}”`, entityType: "inquiry", entityId: inq.id });
      return { ok: true };
    }

    if (inq.batchId === batchId && inq.current === status) return { ok: true };
    const batch = await getBatch(batchId);
    if (!batch) return { ok: false, error: "That batch no longer exists." };
    if (status === "registered" && (await registeredCount(batch.id, inq.id)) >= batch.seats) {
      return { ok: false, error: `“${batch.name}” is full (${batch.seats} seats). Add seats to the batch first.` };
    }

    await db.batch([
      db.update(inquiries).set({ ieltsBatchId: batch.id, ieltsRegistration: status }).where(eq(inquiries.id, inq.id)),
      db.insert(inquiryEvents).values({ inquiryId: inq.id, type: "ielts", body: `${STATUS_TEXT[status]} “${batch.name}”`, actorId: actor.id }),
    ]);
    await logActivity({
      actorId: actor.id,
      action: `ielts.${status}`,
      summary: `${status === "registered" ? "Registered" : status === "cancelled" ? "Cancelled" : "Marked interested:"} ${inq.name} (${inq.ref}) ${status === "registered" ? "in" : status === "cancelled" ? "in" : "for"} “${batch.name}”`,
      entityType: "inquiry",
      entityId: inq.id,
    });
    return { ok: true };
  });
}

/* ---------- Add a student who registered in person, by phone or on WhatsApp ---------- */

const CHANNELS = ["Walk-in", "Phone", "WhatsApp"] as const;

const addStudentSchema = z.object({
  batchId: z.uuid(),
  name: z.string().trim().min(2, "Enter their name").max(120),
  phone: z.string().trim().refine(isLkPhone, "Enter a Sri Lankan number, e.g. 077 123 4567"),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]),
  channel: z.enum(CHANNELS),
});

export type AddStudentResult = IeltsResult & { reused?: string };

/** "  Nimali  Perera " and "nimali perera" are the same name. */
const sameName = (a: string, b: string) => a.trim().replace(/\s+/g, " ").toLowerCase() === b.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Registers a student directly (uses a seat). If an enquiry with the same phone number AND name
 * exists, that enquiry is registered instead of creating a duplicate. Someone already registered in
 * another batch is not moved (staff do that from the enquiry). No emails are sent.
 */
export async function addStudent(input: z.input<typeof addStudentSchema>): Promise<AddStudentResult> {
  let reused: string | undefined;
  const result = await run("ielts.registrations", async (actor) => {
    const parsed = addStudentSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of parsed.error.issues) fieldErrors[i.path.join(".")] ??= i.message;
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
    }
    const d = parsed.data;
    const batch = await getBatch(d.batchId);
    if (!batch) return { ok: false, error: "That batch no longer exists." };

    const phoneE164 = toE164(d.phone);
    // Families often share one phone, so the phone number alone doesn't identify the student:
    // reuse an earlier enquiry only when the name matches too. Otherwise create a new enquiry
    // (the enquiry panel still lists the other enquiries from the same number).
    const samePhone = await db
      .select({ id: inquiries.id, ref: inquiries.ref, name: inquiries.name, batchId: inquiries.ieltsBatchId, registration: inquiries.ieltsRegistration })
      .from(inquiries)
      .where(eq(inquiries.phoneE164, phoneE164))
      .orderBy(desc(inquiries.createdAt))
      .limit(20);
    const existing = samePhone.find((e) => sameName(e.name, d.name));

    if (existing?.registration === "registered" && existing.batchId === batch.id) {
      return { ok: false, error: `${existing.name} (${existing.ref}) is already registered in “${batch.name}”.` };
    }
    // Never move someone out of another batch silently; that's done from their enquiry on purpose
    if (existing?.registration === "registered" && existing.batchId && existing.batchId !== batch.id) {
      const other = await getBatch(existing.batchId);
      return {
        ok: false,
        error: `${existing.name} (${existing.ref}) is already registered in “${other?.name ?? "another batch"}”. To move them, open that enquiry and change the batch there.`,
      };
    }

    if ((await registeredCount(batch.id, existing?.id)) >= batch.seats) {
      return { ok: false, error: `“${batch.name}” is full (${batch.seats} seats). Add seats to the batch first.` };
    }

    if (existing) {
      reused = existing.ref;
      await db.batch([
        db.update(inquiries).set({ ieltsBatchId: batch.id, ieltsRegistration: "registered" }).where(eq(inquiries.id, existing.id)),
        db.insert(inquiryEvents).values({ inquiryId: existing.id, type: "ielts", body: `registered them in “${batch.name}” (${d.channel.toLowerCase()})`, actorId: actor.id }),
      ]);
      await logActivity({ actorId: actor.id, action: "ielts.registered", summary: `Registered ${d.name} (${existing.ref}) in “${batch.name}” (${d.channel})`, entityType: "inquiry", entityId: existing.id });
      return { ok: true };
    }

    const now = new Date();
    const [row] = await db
      .insert(inquiries)
      .values({
        source: "IELTS",
        status: "Contacted",
        name: d.name,
        phone: d.phone,
        phoneE164,
        email: d.email || null,
        service: `IELTS Preparation · ${batch.name}`,
        method: d.channel === "WhatsApp" ? "WhatsApp" : "Call",
        message: `Registered by ${actor.name} (${d.channel.toLowerCase()}).`,
        firstContactedAt: now,
        ieltsBatchId: batch.id,
        ieltsRegistration: "registered",
      })
      .returning({ id: inquiries.id, ref: inquiries.ref });
    await db.insert(inquiryEvents).values([
      { inquiryId: row.id, type: "created", actorId: actor.id },
      { inquiryId: row.id, type: "ielts", body: `registered them in “${batch.name}” (${d.channel.toLowerCase()})`, actorId: actor.id },
    ]);
    await logActivity({ actorId: actor.id, action: "ielts.registered", summary: `Added ${d.name} (${row.ref}) to “${batch.name}” (${d.channel})`, entityType: "inquiry", entityId: row.id });
    return { ok: true };
  });
  return result.ok ? { ...result, reused } : result;
}
