"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth-guard";
import { promotionInputSchema, type PopupContent, type PromotionInput } from "@/lib/cms/schema";
import { db } from "@/lib/db";
import { promotions } from "@/lib/db/schema";
import { deleteMediaIfUnused } from "@/lib/media";
import { markContentManaged } from "@/lib/cms";
import { refreshPublicSite } from "@/lib/settings/refresh";

/* Admin → Promotions: popups and top banners. Saving refreshes the website immediately. */

export type PromoResult = { ok: true; id?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function run(fn: (actor: StaffUser) => Promise<PromoResult>): Promise<PromoResult> {
  try {
    const actor = await assertPermission("content.manage");
    const r = await fn(actor);
    if (r.ok) {
      refreshPublicSite("promotions");
      revalidatePath("/admin/promotions");
    }
    return r;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[promotions]", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

const imageId = (c: unknown) => (c as Partial<PopupContent>)?.image?.id ?? null;

export async function savePromotion(id: string | null, input: PromotionInput): Promise<PromoResult> {
  return run(async (actor) => {
    const parsed = promotionInputSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of parsed.error.issues) fieldErrors[i.path.join(".")] ??= i.message;
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
    }
    const p = parsed.data;
    // A custom image is only kept when the popup uses it
    if (p.kind === "popup" && p.content.imageMode !== "custom") p.content.image = null;
    const values = {
      kind: p.kind,
      name: p.name,
      enabled: p.enabled,
      startsAt: p.startsAt ? new Date(p.startsAt) : null,
      endsAt: p.endsAt ? new Date(p.endsAt) : null,
      pages: p.pages,
      frequency: p.frequency,
      content: p.content,
    };

    if (id) {
      const [old] = await db.select({ content: promotions.content }).from(promotions).where(eq(promotions.id, z.uuid().parse(id))).limit(1);
      if (!old) return { ok: false, error: "This promotion no longer exists." };
      await db.update(promotions).set(values).where(eq(promotions.id, id));
      if (imageId(old.content) !== imageId(p.content)) await deleteMediaIfUnused(imageId(old.content));
      await logActivity({ actorId: actor.id, action: "promotion.update", summary: `Updated ${p.kind} “${p.name}”${p.enabled ? "" : " (off)"}`, entityType: "promotion", entityId: id });
      return { ok: true, id };
    }
    await markContentManaged("promotions"); // from now on the built-in popup never comes back
    const [row] = await db.insert(promotions).values(values).returning({ id: promotions.id });
    await logActivity({ actorId: actor.id, action: "promotion.create", summary: `Created ${p.kind} “${p.name}”${p.enabled ? "" : " (off)"}`, entityType: "promotion", entityId: row.id });
    return { ok: true, id: row.id };
  });
}

export async function setPromotionEnabled(id: string, enabled: boolean): Promise<PromoResult> {
  return run(async (actor) => {
    const [row] = await db.update(promotions).set({ enabled }).where(eq(promotions.id, z.uuid().parse(id))).returning({ name: promotions.name, kind: promotions.kind });
    if (!row) return { ok: false, error: "This promotion no longer exists." };
    await logActivity({ actorId: actor.id, action: enabled ? "promotion.on" : "promotion.off", summary: `Turned ${enabled ? "on" : "off"} ${row.kind} “${row.name}”`, entityType: "promotion", entityId: id });
    return { ok: true };
  });
}

export async function deletePromotion(id: string): Promise<PromoResult> {
  return run(async (actor) => {
    // Deleting the last promotion must leave the site with none, not bring back the built-in popup
    await markContentManaged("promotions");
    const [row] = await db.delete(promotions).where(eq(promotions.id, z.uuid().parse(id))).returning();
    if (row) {
      await deleteMediaIfUnused(imageId(row.content));
      await logActivity({ actorId: actor.id, action: "promotion.delete", summary: `Deleted ${row.kind} “${row.name}”`, entityType: "promotion", entityId: id });
    }
    return { ok: true };
  });
}
