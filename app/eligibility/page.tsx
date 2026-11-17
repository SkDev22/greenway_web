import type { Metadata } from "next";
import { EligibilityFlow } from "@/components/eligibility/eligibility-flow";
import { GOAL_PARAM } from "@/lib/site";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Free eligibility check",
  description: "Seven quick questions. No documents needed. A consultant follows up with your visa options.",
};

export default async function EligibilityPage({ searchParams }: { searchParams: Promise<{ goal?: string }> }) {
  const [{ goal }, settings] = await Promise.all([searchParams, getSettings()]);
  return <EligibilityFlow initialGoal={goal ? GOAL_PARAM[goal] : undefined} budgetOptions={settings.eligibility.budgetOptions} />;
}
