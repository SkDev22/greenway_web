import type { Metadata } from "next";
import { EligibilityBuilder } from "@/components/admin/eligibility-builder";
import { PageHeader } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { listVersions, loadDraft } from "@/lib/eligibility-store";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "Eligibility check" };

export default async function EligibilityBuilderPage() {
  const staff = await requirePermission("eligibility.edit");
  const [draft, versions] = await Promise.all([loadDraft(), listVersions()]);

  return (
    <>
      <PageHeader
        title="Eligibility check"
        description="Questions, “show only if” rules and results for the free eligibility check. Edit the draft, preview it, then publish."
      />
      <EligibilityBuilder
        initial={draft.config}
        hasDraft={draft.draftId !== null}
        draftUpdatedAt={draft.updatedAt?.toISOString() ?? null}
        publishedVersion={draft.publishedVersion}
        versions={versions.map((v) => ({ ...v, createdAt: v.createdAt.toISOString(), updatedAt: v.updatedAt.toISOString(), publishedAt: v.publishedAt?.toISOString() ?? null }))}
        canPublish={can(staff.role, "eligibility.publish")}
      />
    </>
  );
}
