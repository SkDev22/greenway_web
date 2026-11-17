import type { Metadata } from "next";
import { InquiriesInbox } from "@/components/admin/inquiries-inbox";
import { requirePermission } from "@/lib/auth-guard";
import { sampleInquiries } from "@/lib/sample-inquiries";

export const metadata: Metadata = { title: "Inquiries" };

export default async function InquiriesPage() {
  await requirePermission("inquiries.view");
  // Phase 3 replaces the sample data with the real inbox (docs/BACKEND-PLAN.md).
  return <InquiriesInbox inquiries={sampleInquiries} />;
}
