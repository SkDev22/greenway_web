import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { PromotionsManager, type AdminPromotion } from "@/components/admin/promotions-manager";
import { PageHeader } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { promotions } from "@/lib/db/schema";
import { getIeltsOverview } from "@/lib/settings";
import { loadContentState } from "@/lib/cms";

export const metadata: Metadata = { title: "Promotions" };

export default async function PromotionsPage() {
  await requirePermission("content.manage");
  const [rows, ielts, state] = await Promise.all([db.select().from(promotions).orderBy(desc(promotions.updatedAt)), getIeltsOverview(), loadContentState()]);

  const items: AdminPromotion[] = rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    name: r.name,
    enabled: r.enabled,
    startsAt: r.startsAt?.toISOString() ?? null,
    endsAt: r.endsAt?.toISOString() ?? null,
    pages: r.pages,
    frequency: r.frequency,
    content: r.content,
    updatedAt: r.updatedAt.toISOString(),
  })) as AdminPromotion[];

  return (
    <>
      <PageHeader title="Promotions" description="The popup and the thin announcement bar at the top of the website. Schedule them to switch on and off by themselves." />
      <PromotionsManager items={items} ielts={ielts} managed={state.promotions} />
    </>
  );
}
