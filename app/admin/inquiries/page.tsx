import type { Metadata } from "next";
import { InquiriesInbox } from "@/components/admin/inquiries-inbox";
import { sampleInquiries } from "@/lib/sample-inquiries";

export const metadata: Metadata = { title: "Inquiries" };

export default function InquiriesPage() {
  // TODO: load from your database instead of sample data.
  return <InquiriesInbox inquiries={sampleInquiries} />;
}
