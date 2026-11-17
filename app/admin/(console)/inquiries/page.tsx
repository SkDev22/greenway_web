import type { Metadata } from "next";
import { InquiriesInbox } from "@/components/admin/inquiries-inbox";
import { assignableStaff, getInquiryDetail, inboxKpis, listInquiries, parseFilters } from "@/lib/admin/inquiries";
import { requirePermission } from "@/lib/auth-guard";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "Inquiries" };

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requirePermission("inquiries.view");
  const filters = parseFilters(await searchParams);

  const [list, kpis, staffOptions, selected] = await Promise.all([
    listInquiries(filters, staff.id),
    inboxKpis(),
    assignableStaff(),
    filters.ref ? getInquiryDetail(filters.ref) : Promise.resolve(null),
  ]);

  return (
    <InquiriesInbox
      list={list}
      kpis={kpis}
      filters={filters}
      selected={selected}
      missingRef={filters.ref && !selected ? filters.ref : null}
      staffOptions={staffOptions}
      currentUserId={staff.id}
      canExport={can(staff.role, "inquiries.export")}
      canDelete={can(staff.role, "inquiries.delete")}
    />
  );
}
