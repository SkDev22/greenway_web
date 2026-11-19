import "server-only";
import { unstable_cache } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";

/*
 * System settings (Admin → System, super admins only). Stored in site_settings under the key
 * "system", separate from the settings staff edit, so only system.manage can change them.
 */

export const systemSettingsSchema = z.object({
  /** Closed enquiries are deleted this many years after their last update (Privacy Policy uses it too) */
  retentionYears: z.coerce.number().int().min(1).max(10),
  /** When on, public forms are paused and ask visitors to WhatsApp or call instead */
  maintenance: z.boolean(),
});
export type SystemSettings = z.infer<typeof systemSettingsSchema>;

export const SYSTEM_DEFAULTS: SystemSettings = { retentionYears: 3, maintenance: false };
export const SYSTEM_KEY = "system";
export const SYSTEM_TAG = "site-settings"; // shares the settings cache tag

export async function loadSystemFresh(): Promise<SystemSettings> {
  const [row] = await db.select({ value: siteSettings.value }).from(siteSettings).where(eq(siteSettings.key, SYSTEM_KEY)).limit(1);
  const parsed = systemSettingsSchema.safeParse(row?.value);
  return parsed.success ? parsed.data : SYSTEM_DEFAULTS;
}

const readSystem = unstable_cache(loadSystemFresh, ["system-settings-v1"], { tags: [SYSTEM_TAG], revalidate: 60 * 60 });

export async function getSystemSettings(): Promise<SystemSettings> {
  try {
    return await readSystem();
  } catch (e) {
    console.error("[system] settings unavailable; using defaults", e);
    return SYSTEM_DEFAULTS;
  }
}

/** Maintenance mode check for public forms. Reads uncached, so switching it takes effect at once. */
export async function formsPaused(): Promise<boolean> {
  try {
    return (await loadSystemFresh()).maintenance;
  } catch {
    return false;
  }
}
