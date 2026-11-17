/**
 * Super admin accounts and lockout recovery. Run on the developer's machine only.
 *
 *   Create a super admin (prints a temporary password, shown once):
 *     npx tsx --env-file=.env.local scripts/create-super-admin.ts create you@example.com "Your Name"
 *
 *   Locked out? Reset a super admin's password (temporary, must be changed at next sign-in):
 *     npx tsx --env-file=.env.local scripts/create-super-admin.ts reset-password you@example.com
 *
 *   Lost the authenticator phone? Turn off two-factor (they must set it up again at next sign-in):
 *     npx tsx --env-file=.env.local scripts/create-super-admin.ts reset-2fa you@example.com
 *
 * Point DATABASE_URL at the right database (development or production) before running.
 */
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { auth } from "../lib/auth";
import { logActivity } from "../lib/audit";
import { db } from "../lib/db";
import { twoFactor, user } from "../lib/db/auth-schema";

const [command, rawEmail, name] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();

/** 4 groups of 4 readable characters, e.g. "k7Qm-x2Pa-9fRt-Lw3n" (no 0/O, 1/l/I) */
function temporaryPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(16);
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return s.match(/.{4}/g)!.join("-");
}

function usage(): never {
  console.error(`Usage:
  create          <email> "<name>"
  reset-password  <email>
  reset-2fa       <email>`);
  process.exit(1);
}

async function findUser() {
  const [u] = await db.select().from(user).where(eq(user.email, email!)).limit(1);
  if (!u) {
    console.error(`No account with email ${email}`);
    process.exit(1);
  }
  return u;
}

async function main() {
  if (!email || !email.includes("@")) usage();
  const ctx = await auth.$context;

  if (command === "create") {
    if (!name) usage();
    const password = temporaryPassword();
    const { user: created } = await auth.api.createUser({
      body: { email, name, password, role: "super_admin", data: { mustChangePassword: true } },
    });
    await logActivity({ actorId: null, action: "staff.create", summary: `Created super admin ${name} (script)`, entityType: "user", entityId: created.id, security: true });
    console.log(`\nSuper admin created: ${name} <${email}>`);
    console.log(`Temporary password:  ${password}`);
    console.log("\nSign in at /admin/login. You'll be asked to set your own password and two-factor authentication.\n");
    return;
  }

  if (command === "reset-password") {
    const u = await findUser();
    const password = temporaryPassword();
    await ctx.internalAdapter.updatePassword(u.id, await ctx.password.hash(password));
    await db.update(user).set({ mustChangePassword: true, banned: false }).where(eq(user.id, u.id));
    await ctx.internalAdapter.deleteUserSessions(u.id);
    await logActivity({ actorId: null, action: "staff.reset_password", summary: `Password reset for ${u.name} (script)`, entityType: "user", entityId: u.id, security: true });
    console.log(`\nTemporary password for ${u.email}: ${password}\nAll their sessions were signed out.\n`);
    return;
  }

  if (command === "reset-2fa") {
    const u = await findUser();
    await db.delete(twoFactor).where(eq(twoFactor.userId, u.id));
    await db.update(user).set({ twoFactorEnabled: false }).where(eq(user.id, u.id));
    await ctx.internalAdapter.deleteUserSessions(u.id);
    await logActivity({ actorId: null, action: "staff.reset_2fa", summary: `Two-factor reset for ${u.name} (script)`, entityType: "user", entityId: u.id, security: true });
    console.log(`\nTwo-factor turned off for ${u.email}. They'll set it up again at next sign-in.\n`);
    return;
  }

  usage();
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e?.body?.message ?? e?.message ?? e);
    process.exit(1);
  },
);
