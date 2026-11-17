"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, count, eq, ne, or, isNull } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { twoFactor, user } from "@/lib/db/auth-schema";
import { canManage, manageableRoles, ROLE_LABELS, ROLES, type Role } from "@/lib/roles";

/*
 * Staff management. Rules (docs/BACKEND-PLAN.md §4.3):
 * - Super admins manage everyone; admins manage consultants and content editors only.
 * - Nobody changes, disables or removes their own account here (use My account).
 * - There is always at least one active super admin.
 */

export type StaffActionResult = { ok: true; message: string; tempPassword?: string } | { ok: false; error: string };

/** 4 groups of 4 readable characters, e.g. "k7Qm-x2Pa-9fRt-Lw3n" */
function temporaryPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(randomBytes(16), (b) => chars[b % chars.length]).join("").match(/.{4}/g)!.join("-");
}

async function run(fn: (actor: StaffUser) => Promise<StaffActionResult>): Promise<StaffActionResult> {
  try {
    const actor = await assertPermission("staff.manage");
    const result = await fn(actor);
    revalidatePath("/admin/staff");
    return result;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[staff]", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/** Load the target and check the actor may manage them. */
async function target(actor: StaffUser, userId: string) {
  const [t] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
  if (!t) throw new ForbiddenError("That staff member no longer exists.");
  if (t.id === actor.id) throw new ForbiddenError("Use My account to change your own account.");
  if (!canManage(actor.role, t.role)) throw new ForbiddenError(`Only a super admin can change ${ROLE_LABELS[t.role as Role] ?? "this"} accounts.`);
  return t;
}

/** Throws if `userId` is the last active super admin. */
async function keepOneSuperAdmin(userId: string) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(user)
    .where(and(eq(user.role, "super_admin"), ne(user.id, userId), or(eq(user.banned, false), isNull(user.banned))));
  if (n === 0) throw new ForbiddenError("There must always be at least one active super admin.");
}

const signOutEverywhere = async (userId: string) => (await auth.$context).internalAdapter.deleteUserSessions(userId);

/* ---------- Create ---------- */

const createSchema = z.object({
  name: z.string().trim().min(2, "Enter their name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  role: z.enum(ROLES),
});

export async function createStaff(input: z.input<typeof createSchema>): Promise<StaffActionResult> {
  return run(async (actor) => {
    const parsed = createSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form" };
    const { name, email, role } = parsed.data;
    if (!manageableRoles(actor.role).includes(role)) return { ok: false, error: `You can't create ${ROLE_LABELS[role]} accounts.` };

    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
    if (existing) return { ok: false, error: "A staff account with that email already exists." };

    const password = temporaryPassword();
    const { user: created } = await auth.api.createUser({
      body: { email, name, password, role, data: { mustChangePassword: true } },
    });
    await logActivity({ actorId: actor.id, action: "staff.create", summary: `Added ${name} as ${ROLE_LABELS[role]}`, entityType: "user", entityId: created.id, details: { email, role } });
    return { ok: true, message: `${name} can now sign in with this temporary password.`, tempPassword: password };
  });
}

/* ---------- Change role ---------- */

export async function changeRole(input: { userId: string; role: string }): Promise<StaffActionResult> {
  return run(async (actor) => {
    const role = z.enum(ROLES).parse(input.role);
    const t = await target(actor, input.userId);
    if (!manageableRoles(actor.role).includes(role)) return { ok: false, error: `You can't give the ${ROLE_LABELS[role]} role.` };
    if (t.role === role) return { ok: true, message: "No change." };
    if (t.role === "super_admin") await keepOneSuperAdmin(t.id);

    await db.update(user).set({ role }).where(eq(user.id, t.id));
    await logActivity({ actorId: actor.id, action: "staff.role_changed", summary: `Changed ${t.name} from ${ROLE_LABELS[t.role as Role]} to ${ROLE_LABELS[role]}`, entityType: "user", entityId: t.id, details: { from: t.role, to: role } });
    return { ok: true, message: `${t.name} is now ${ROLE_LABELS[role]}. If their new role needs two-factor, they'll be asked to set it up.` };
  });
}

/* ---------- Reset password ---------- */

export async function resetPassword(input: { userId: string }): Promise<StaffActionResult> {
  return run(async (actor) => {
    const t = await target(actor, input.userId);
    const ctx = await auth.$context;
    const password = temporaryPassword();
    await ctx.internalAdapter.updatePassword(t.id, await ctx.password.hash(password));
    await db.update(user).set({ mustChangePassword: true }).where(eq(user.id, t.id));
    await signOutEverywhere(t.id);
    await logActivity({ actorId: actor.id, action: "staff.reset_password", summary: `Reset the password for ${t.name}`, entityType: "user", entityId: t.id, security: true });
    return { ok: true, message: `New temporary password for ${t.name}. They've been signed out everywhere.`, tempPassword: password };
  });
}

/* ---------- Reset two-factor (lost phone) ---------- */

export async function resetTwoFactor(input: { userId: string }): Promise<StaffActionResult> {
  return run(async (actor) => {
    const t = await target(actor, input.userId);
    await db.delete(twoFactor).where(eq(twoFactor.userId, t.id));
    await db.update(user).set({ twoFactorEnabled: false }).where(eq(user.id, t.id));
    await signOutEverywhere(t.id);
    await logActivity({ actorId: actor.id, action: "staff.reset_2fa", summary: `Reset two-factor for ${t.name}`, entityType: "user", entityId: t.id, security: true });
    return { ok: true, message: `Two-factor reset for ${t.name}. They'll set it up again at their next sign-in.` };
  });
}

/* ---------- Disable / enable ---------- */

export async function setDisabled(input: { userId: string; disabled: boolean }): Promise<StaffActionResult> {
  return run(async (actor) => {
    const t = await target(actor, input.userId);
    if (input.disabled && t.role === "super_admin") await keepOneSuperAdmin(t.id);
    await db.update(user).set({ banned: input.disabled, banReason: input.disabled ? `Disabled by ${actor.name}` : null }).where(eq(user.id, t.id));
    if (input.disabled) await signOutEverywhere(t.id);
    await logActivity({ actorId: actor.id, action: input.disabled ? "staff.disable" : "staff.enable", summary: `${input.disabled ? "Disabled" : "Re-enabled"} ${t.name}`, entityType: "user", entityId: t.id });
    return { ok: true, message: input.disabled ? `${t.name} can no longer sign in.` : `${t.name} can sign in again.` };
  });
}

/* ---------- Sign out everywhere ---------- */

export async function signOutStaff(input: { userId: string }): Promise<StaffActionResult> {
  return run(async (actor) => {
    const t = await target(actor, input.userId);
    await signOutEverywhere(t.id);
    await logActivity({ actorId: actor.id, action: "staff.sign_out", summary: `Signed ${t.name} out on all devices`, entityType: "user", entityId: t.id, security: true });
    return { ok: true, message: `${t.name} has been signed out on all devices.` };
  });
}

/* ---------- Remove ---------- */

export async function removeStaff(input: { userId: string }): Promise<StaffActionResult> {
  return run(async (actor) => {
    const t = await target(actor, input.userId);
    if (t.role === "super_admin") await keepOneSuperAdmin(t.id);
    // Sessions, passwords and 2FA rows are removed by cascade; their enquiries and activity stay (actor becomes empty).
    await db.delete(user).where(eq(user.id, t.id));
    await logActivity({ actorId: actor.id, action: "staff.remove", summary: `Removed ${t.name} (${t.email})`, entityType: "user", entityId: t.id, details: { name: t.name, email: t.email, role: t.role } });
    return { ok: true, message: `${t.name} has been removed.` };
  });
}
