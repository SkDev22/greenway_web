"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { getStaff } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { session, user } from "@/lib/db/auth-schema";

/* My account: these work during first-time setup too (only a signed-in session is required). */

export type PasswordState = { status: "idle" } | { status: "error"; message: string } | { status: "success" };

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z.string().min(12, "Use at least 12 characters").max(128, "Use at most 128 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { message: "The new passwords don't match", path: ["confirm"] })
  .refine((d) => d.next !== d.current, { message: "Choose a password different from the current one", path: ["next"] });

export async function changePassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const staff = await getStaff();
  if (!staff) return { status: "error", message: "Your session has ended. Please sign in again." };

  const parsed = passwordSchema.safeParse({
    current: formData.get("current"),
    next: formData.get("next"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form" };

  const h = await headers();
  try {
    // Keep this session (Better Auth's revokeOtherSessions would replace it mid-request and bounce the
    // page through the login redirect); other devices are signed out below instead.
    await auth.api.changePassword({
      headers: h,
      body: { currentPassword: parsed.data.current, newPassword: parsed.data.next, revokeOtherSessions: false },
    });
  } catch {
    return { status: "error", message: "Your current password is incorrect." };
  }

  const current = await auth.api.getSession({ headers: h });
  if (current) {
    await db.delete(session).where(and(eq(session.userId, staff.id), ne(session.id, current.session.id)));
  }
  await db.update(user).set({ mustChangePassword: false }).where(eq(user.id, staff.id));
  await logActivity({ actorId: staff.id, action: "account.password_changed", summary: "Changed their password", entityType: "user", entityId: staff.id, security: true });
  revalidatePath("/admin", "layout");
  return { status: "success" };
}

const nameSchema = z.string().trim().min(2, "Enter your name").max(80);

export async function updateName(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const staff = await getStaff();
  if (!staff) return { status: "error", message: "Your session has ended. Please sign in again." };
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Enter your name" };
  if (parsed.data === staff.name) return { status: "success" };

  await db.update(user).set({ name: parsed.data }).where(eq(user.id, staff.id));
  await logActivity({ actorId: staff.id, action: "account.name_changed", summary: `Changed their name to ${parsed.data}`, entityType: "user", entityId: staff.id, details: { from: staff.name, to: parsed.data } });
  revalidatePath("/admin", "layout");
  return { status: "success" };
}

/** Called by the two-factor component after a change made through the auth client, to log it. */
export async function recordTwoFactorChange(kind: "enabled" | "disabled" | "backup_codes") {
  const staff = await getStaff();
  if (!staff) return;
  const summary = { enabled: "Turned on two-factor authentication", disabled: "Turned off two-factor authentication", backup_codes: "Generated new backup codes" }[kind];
  await logActivity({ actorId: staff.id, action: `account.2fa_${kind}`, summary, entityType: "user", entityId: staff.id, security: true });
  revalidatePath("/admin", "layout");
}
