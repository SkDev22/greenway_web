import type { Metadata } from "next";
import { EligibilityFlow } from "@/components/eligibility/eligibility-flow";
import { getStaff } from "@/lib/auth-guard";
import { answersFromGoal } from "@/lib/eligibility-form";
import { getPublishedForm, loadDraft } from "@/lib/eligibility-store";
import { can } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Free eligibility check",
  description: "A few quick questions. No documents needed. A consultant follows up with your visa options.",
};

/**
 * The form comes from Admin → Eligibility check (published version).
 * ?goal=<link name> preselects the first answer (e.g. /eligibility?goal=nursing for ads).
 * ?preview=draft shows the unpublished draft to signed-in staff who can edit it; nothing is saved.
 */
export default async function EligibilityPage({ searchParams }: { searchParams: Promise<{ goal?: string; preview?: string }> }) {
  const { goal, preview } = await searchParams;

  let form = await getPublishedForm();
  let isPreview = false;
  if (preview === "draft") {
    const staff = await getStaff();
    if (staff && can(staff.role, "eligibility.edit")) {
      form = { version: -1, config: (await loadDraft()).config };
      isPreview = true;
    }
  }

  return <EligibilityFlow form={form.config} version={form.version} preview={isPreview} initialAnswers={answersFromGoal(form.config, goal)} />;
}
