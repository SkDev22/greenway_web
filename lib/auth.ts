import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, captcha, twoFactor } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";
import { db, schema } from "@/lib/db";
import { logActivity } from "@/lib/audit";
import { checkFailedSignIns } from "@/lib/security-alerts";
import { MAX_SESSION_HOURS, staffSessionExpiry } from "@/lib/staff-session";

/*
 * Staff authentication (docs/BACKEND-PLAN.md, Phase 2).
 *
 * - Email + password only. Public sign-up is OFF: accounts are created by the
 *   create-super-admin script or from Admin → Staff.
 * - Roles live in lib/roles.ts. The admin plugin provides the role/banned columns and
 *   server-side createUser, but its HTTP endpoints are disabled for every role (empty
 *   permissions below): staff management goes through our own server actions in
 *   app/admin/(console)/staff/actions.ts, which enforce "admins can't manage admins".
 * - Two-factor (authenticator app) is required for super admins and admins (enforced in
 *   lib/auth-guard.ts).
 * - Sessions end at midnight Sri Lanka time (lib/staff-session.ts): staff sign in every morning.
 * - Not "server-only" so the scripts/ folder can import it; only import it from server code.
 */

const ac = createAccessControl(defaultStatements);
const noAdminEndpoints = ac.newRole({ user: [], session: [] });

export const auth = betterAuth({
  appName: "Greenway Visa Center",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },

  user: {
    additionalFields: {
      /** Set when an admin creates the account or resets the password; cleared when the user sets their own. */
      mustChangePassword: { type: "boolean", defaultValue: false, required: false, input: false },
    },
  },

  // Staff sign in every morning and are signed out at the end of the day (lib/staff-session.ts):
  // each session's end is set when it's created (databaseHooks below) and is never extended.
  session: {
    expiresIn: MAX_SESSION_HOURS * 60 * 60, // upper limit; also the cookie lifetime
    disableSessionRefresh: true,
  },

  // Slows down password guessing. "database" works on serverless, where memory isn't shared.
  rateLimit: { enabled: true, storage: "database", window: 60, max: 30 },

  databaseHooks: {
    session: {
      create: {
        // End of the working day: next midnight in Sri Lanka (or 16 hours, whichever is sooner)
        before: async (session) => ({ data: { ...session, expiresAt: staffSessionExpiry() } }),
        after: async (session) => {
          await logActivity({
            actorId: session.userId,
            action: "auth.sign_in",
            summary: "Signed in",
            security: true,
            details: { ip: session.ipAddress ?? null, userAgent: session.userAgent ?? null },
          });
        },
      },
    },
  },

  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/email" && ctx.context.returned instanceof APIError) {
        const email = typeof ctx.body?.email === "string" ? ctx.body.email.toLowerCase().slice(0, 200) : "unknown";
        await logActivity({
          actorId: null,
          action: "auth.sign_in_failed",
          summary: `Failed sign-in for ${email}`,
          security: true,
          details: { email, reason: ctx.context.returned.message },
        });
        // Email super admins when one address reaches 5 failed sign-ins in 15 minutes
        await checkFailedSignIns(email);
      }
    }),
  },

  plugins: [
    admin({
      ac,
      roles: {
        super_admin: noAdminEndpoints,
        admin: noAdminEndpoints,
        consultant: noAdminEndpoints,
        content_editor: noAdminEndpoints,
      },
      defaultRole: "consultant",
      adminRoles: [],
    }),
    twoFactor({
      issuer: "Greenway Visa Center",
      backupCodeOptions: { amount: 8 },
    }),
    // Bot check on the staff login (same Cloudflare Turnstile keys as the public forms); off when keys are not set
    ...(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
      ? [captcha({ provider: "cloudflare-turnstile", secretKey: process.env.TURNSTILE_SECRET_KEY, endpoints: ["/sign-in/email"] })]
      : []),
    nextCookies(), // must stay last: lets server actions set the session cookie
  ],
});

export type Session = typeof auth.$Infer.Session;
