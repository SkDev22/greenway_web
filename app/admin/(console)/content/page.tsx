import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { ContentManager } from "@/components/admin/content-manager";
import { PageHeader } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { BUILT_IN_FAQS, loadContentState } from "@/lib/cms";
import { db } from "@/lib/db";
import { faqs, teamMembers, testimonials } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Website content" };

const TABS = ["testimonials", "team", "faqs"] as const;

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requirePermission("content.manage");
  const { tab } = await searchParams;
  const active = (TABS as readonly string[]).includes(tab ?? "") ? (tab as (typeof TABS)[number]) : "testimonials";

  const [t, m, f, state] = await Promise.all([
    db.select().from(testimonials).orderBy(asc(testimonials.sortOrder), asc(testimonials.createdAt)),
    db.select().from(teamMembers).orderBy(asc(teamMembers.sortOrder), asc(teamMembers.createdAt)),
    db.select().from(faqs).orderBy(asc(faqs.sortOrder), asc(faqs.createdAt)),
    loadContentState(),
  ]);

  return (
    <>
      <PageHeader title="Website content" description="Client stories on the home page, the team on the About page, and the home page FAQs. Changes go live as soon as you save." />
      <ContentManager
        tab={active}
        testimonials={t.map(({ createdAt, updatedAt, ...r }) => r)}
        team={m.map(({ createdAt, updatedAt, ...r }) => r)}
        faqs={f.map(({ createdAt, updatedAt, ...r }) => r)}
        builtInFaqCount={BUILT_IN_FAQS.length}
        faqsManaged={state.faqs}
      />
    </>
  );
}
