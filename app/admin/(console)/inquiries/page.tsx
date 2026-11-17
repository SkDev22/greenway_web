import type { Metadata } from "next";
import { InquiriesInbox } from "@/components/admin/inquiries-inbox";
import { assignableStaff, getInquiryDetail, inboxKpis, listInquiries, parseFilters } from "@/lib/admin/inquiries";
import { listBatches } from "@/lib/admin/ielts";
import { requirePermission } from "@/lib/auth-guard";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "Inquiries" };

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requirePermission("inquiries.view");
  const filters = parseFilters(await searchParams);

  const canIelts = can(staff.role, "ielts.registrations");
  const [list, kpis, staffOptions, selected, batches] = await Promise.all([
    listInquiries(filters, staff.id),
    inboxKpis(),
    assignableStaff(),
    filters.ref ? getInquiryDetail(filters.ref) : Promise.resolve(null),
    canIelts && filters.ref ? listBatches() : Promise.resolve(null),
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
      ieltsBatches={batches?.map((b) => ({ id: b.id, name: b.name, startsOn: b.startsOn, seats: b.seats, registered: b.registered, status: b.status }))}
    />
  );
}
