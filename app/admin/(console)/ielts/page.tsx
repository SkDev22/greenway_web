import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { IeltsManager } from "@/components/admin/ielts-manager";
import { PageHeader } from "@/components/admin/ui";
import { listBatches, listRegistrations } from "@/lib/admin/ielts";
import { requireStaff } from "@/lib/auth-guard";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "IELTS batches" };

export default async function IeltsPage() {
  const staff = await requireStaff();
  const canManage = can(staff.role, "ielts.manage");
  const canRegistrations = can(staff.role, "ielts.registrations");
  if (!canManage && !canRegistrations) redirect("/admin?denied=1");

  const [batches, registrations] = await Promise.all([listBatches(), canRegistrations ? listRegistrations() : Promise.resolve([])]);

  return (
    <>
      <PageHeader
        title="IELTS batches"
        description="The website always shows the next open batch with seats left. Seats left = seats − confirmed registrations."
      />
      <IeltsManager
        batches={batches.map((b) => ({ ...b, createdAt: undefined, updatedAt: undefined }))}
        registrations={registrations}
        canManage={canManage}
        canRegistrations={canRegistrations}
      />
    </>
  );
}
