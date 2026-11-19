"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";

/** Remove a subscriber completely (e.g. a privacy request). Admins only. */
export async function removeSubscriber(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const actor = await assertPermission("newsletter.export");
    const [row] = await db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.id, z.uuid().parse(id))).returning({ id: newsletterSubscribers.id });
    if (row) await logActivity({ actorId: actor.id, action: "newsletter.remove", summary: "Removed a newsletter subscriber", entityType: "newsletter_subscriber", entityId: row.id });
    revalidatePath("/admin/newsletter");
    return { ok: true };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[newsletter] remove failed", e);
    return { ok: false, error: "Couldn't remove it. Please try again." };
  }
}
