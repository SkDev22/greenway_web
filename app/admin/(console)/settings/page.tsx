import type { Metadata } from "next";
import { asc, desc, eq, gte } from "drizzle-orm";
import { SettingsForms } from "@/components/admin/settings-forms";
import { formatDateTime, PageHeader } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { closures, siteSettings } from "@/lib/db/schema";
import { todayInColombo } from "@/lib/ielts";
import { can } from "@/lib/roles";
import { loadSettingsFresh } from "@/lib/settings";

export const metadata: Metadata = { title: "Site settings" };

export default async function SettingsPage() {
  const staff = await requirePermission("settings.manage");

  const [settings, upcomingClosures, [lastSave]] = await Promise.all([
    loadSettingsFresh(),
    db.select().from(closures).where(gte(closures.endsOn, todayInColombo())).orderBy(asc(closures.startsOn)),
    db
      .select({ at: siteSettings.updatedAt, by: user.name })
      .from(siteSettings)
      .leftJoin(user, eq(user.id, siteSettings.updatedBy))
      .orderBy(desc(siteSettings.updatedAt))
      .limit(1),
  ]);

  return (
    <>
      <PageHeader
        title="Site settings"
        description={
          <>
            Details shown across the website. Changes go live within a few seconds of saving.
            {lastSave && <> Last change: {formatDateTime(lastSave.at)}{lastSave.by ? ` by ${lastSave.by}` : ""}.</>}
          </>
        }
      />
      <SettingsForms
        settings={settings}
        closures={upcomingClosures.map((c) => ({ id: c.id, startsOn: c.startsOn, endsOn: c.endsOn, message: c.message }))}
        canEditNotifications={can(staff.role, "settings.notifications")}
      />
    </>
  );
}
