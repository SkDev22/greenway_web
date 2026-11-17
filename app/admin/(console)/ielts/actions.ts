"use server";

import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { confirmedCount, getBatch } from "@/lib/admin/ielts";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { ieltsBatches, inquiries, inquiryEvents } from "@/lib/db/schema";
import { IELTS_MODES } from "@/lib/ielts";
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
      const confirmed = await confirmedCount(id);
      if (values.seats < confirmed) {
        return { ok: false, error: "Too few seats.", fieldErrors: { seats: `${confirmed} seats are already confirmed` } };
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

const regSchema = z.object({ inquiryId: z.uuid(), status: z.enum(["requested", "confirmed", "cancelled"]) });
const REG_TEXT = { requested: "moved the IELTS seat back to requested", confirmed: "confirmed an IELTS seat", cancelled: "cancelled the IELTS seat" } as const;

export async function setRegistration(input: z.input<typeof regSchema>): Promise<IeltsResult> {
  return run("ielts.registrations", async (actor) => {
    const { inquiryId, status } = regSchema.parse(input);
    const [inq] = await db
      .select({ id: inquiries.id, ref: inquiries.ref, name: inquiries.name, batchId: inquiries.ieltsBatchId, current: inquiries.ieltsRegistration })
      .from(inquiries)
      .where(eq(inquiries.id, inquiryId))
      .limit(1);
    if (!inq?.batchId) return { ok: false, error: "This enquiry isn't registered for a batch." };
    if (inq.current === status) return { ok: true };
    const batch = await getBatch(inq.batchId);
    if (!batch) return { ok: false, error: "The batch no longer exists." };

    if (status === "confirmed" && (await confirmedCount(batch.id)) >= batch.seats) {
      return { ok: false, error: `“${batch.name}” is full. Add seats to the batch first.` };
    }

    await db.batch([
      db.update(inquiries).set({ ieltsRegistration: status }).where(eq(inquiries.id, inq.id)),
      db.insert(inquiryEvents).values({ inquiryId: inq.id, type: "ielts", body: `${REG_TEXT[status]} for “${batch.name}”`, actorId: actor.id }),
    ]);
    await logActivity({
      actorId: actor.id,
      action: `ielts.registration_${status}`,
      summary: `${REG_TEXT[status][0].toUpperCase()}${REG_TEXT[status].slice(1)} for ${inq.name} (${inq.ref}) in “${batch.name}”`,
      entityType: "inquiry",
      entityId: inq.id,
    });
    return { ok: true };
  });
}
