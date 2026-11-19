"use server";

import { revalidatePath, updateTag } from "next/cache";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError } from "@/lib/auth-guard";
import { runCleanup, type CleanupReport } from "@/lib/cleanup";
import { db } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/settings";
import { loadSystemFresh, SYSTEM_KEY, systemSettingsSchema, type SystemSettings } from "@/lib/system";

/* Admin → System (super admins only). */

export type SystemResult = { ok: true; message: string; report?: CleanupReport } | { ok: false; error: string };

async function run(fn: (actorId: string) => Promise<SystemResult>): Promise<SystemResult> {
  try {
    const actor = await assertPermission("system.manage");
    const r = await fn(actor.id);
    revalidatePath("/admin/system");
    return r;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[system]", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function saveSystemSettings(input: SystemSettings): Promise<SystemResult> {
  return run(async (actorId) => {
    const parsed = systemSettingsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Retention must be between 1 and 10 years." };
    const before = await loadSystemFresh();
    await db
      .insert(siteSettings)
      .values({ key: SYSTEM_KEY, value: parsed.data, updatedBy: actorId })
      .onConflictDoUpdate({ target: siteSettings.key, set: { value: parsed.data, updatedBy: actorId, updatedAt: new Date() } });
    const changes = [
      before.retentionYears !== parsed.data.retentionYears && `retention ${before.retentionYears} → ${parsed.data.retentionYears} years`,
      before.maintenance !== parsed.data.maintenance && `maintenance mode ${parsed.data.maintenance ? "ON" : "off"}`,
    ].filter(Boolean);
    if (changes.length) await logActivity({ actorId, action: "system.settings", summary: `Changed system settings: ${changes.join(", ")}`, security: true });
    // The Privacy Policy shows the retention period
    updateTag(CACHE_TAGS.settings);
    revalidatePath("/", "layout");
    return { ok: true, message: parsed.data.maintenance ? "Saved. Maintenance mode is ON: public forms are paused." : "Saved." };
  });
}

export async function cleanupNow(): Promise<SystemResult> {
  return run(async (actorId) => {
    const report = await runCleanup({ actorId, via: "manual" });
    return { ok: true, message: "Clean-up finished.", report };
  });
}

/** Rebuild every public page from the latest saved data (e.g. after someone edited the database directly). */
export async function clearSiteCache(): Promise<SystemResult> {
  return run(async (actorId) => {
    for (const tag of Object.values(CACHE_TAGS)) updateTag(tag);
    revalidatePath("/", "layout");
    await logActivity({ actorId, action: "system.clear_cache", summary: "Cleared the website cache" });
    return { ok: true, message: "Website cache cleared. Every page will be rebuilt from the latest data on its next visit." };
  });
}
