import type { Metadata } from "next";
import { desc, eq, max, ne } from "drizzle-orm";
import { StaffManager, type StaffRow } from "@/components/admin/staff-manager";
import { PageHeader } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { session, user } from "@/lib/db/auth-schema";
import { manageableRoles, type Role } from "@/lib/roles";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage() {
  const actor = await requirePermission("staff.manage");

  const lastSeen = db
    .select({ userId: session.userId, at: max(session.createdAt).as("at") })
    .from(session)
    .groupBy(session.userId)
    .as("last_seen");

  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
      twoFactorEnabled: user.twoFactorEnabled,
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
      lastSignIn: lastSeen.at,
    })
    .from(user)
    .leftJoin(lastSeen, eq(lastSeen.userId, user.id))
    // Admins don't see super admin accounts
    .where(actor.role === "super_admin" ? undefined : ne(user.role, "super_admin"))
    .orderBy(desc(user.createdAt));

  const staff: StaffRow[] = rows.map((r) => ({
    ...r,
    role: r.role as Role,
    banned: Boolean(r.banned),
    twoFactorEnabled: Boolean(r.twoFactorEnabled),
    mustChangePassword: Boolean(r.mustChangePassword),
    createdAt: r.createdAt.toISOString(),
    lastSignIn: r.lastSignIn ? new Date(r.lastSignIn).toISOString() : null,
  }));

  return (
    <>
      <PageHeader
        title="Staff"
        description="Everyone who can sign in to this console. New staff get a temporary password and choose their own at first sign-in."
      />
      <StaffManager staff={staff} actorId={actor.id} assignableRoles={manageableRoles(actor.role)} />
    </>
  );
}
