import type { Metadata } from "next";
import { count, sql } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Panel } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { inquiries } from "@/lib/db/schema";
import { loadSettingsFresh } from "@/lib/settings";

export const metadata: Metadata = { title: "System" };

const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";

type Check = { label: string; status: "ok" | "warn" | "error"; detail: string };

export default async function SystemPage() {
  await requirePermission("system.manage");

  const checks: Check[] = [];

  // Database
  let staffCount = 0;
  let inquiryCount = 0;
  try {
    const started = performance.now();
    await db.execute(sql`select 1`);
    const ms = Math.round(performance.now() - started);
    [[{ n: staffCount }], [{ n: inquiryCount }]] = await Promise.all([db.select({ n: count() }).from(user), db.select({ n: count() }).from(inquiries)]);
    checks.push({ label: "Database", status: ms > 800 ? "warn" : "ok", detail: `Connected · ${ms} ms round trip` });
  } catch (e) {
    checks.push({ label: "Database", status: "error", detail: e instanceof Error ? e.message : "Unreachable" });
  }

  // Email
  const from = process.env.EMAIL_FROM ?? "";
  checks.push(
    !process.env.RESEND_API_KEY
      ? { label: "Email (Resend)", status: "error", detail: "RESEND_API_KEY is not set: no emails are sent" }
      : from.includes("resend.dev")
        ? { label: "Email (Resend)", status: "warn", detail: "Using Resend's test sender: only the account owner receives emails. Verify the domain before launch." }
        : { label: "Email (Resend)", status: "ok", detail: `Sending as ${from}` },
  );
  const savedRecipients = await loadSettingsFresh()
    .then((s) => s.notifications.staffEmails)
    .catch(() => [] as string[]);
  checks.push(
    savedRecipients.length
      ? { label: "Enquiry alerts", status: "ok", detail: `Sent to ${savedRecipients.length} address(es) from Site settings → Notifications` }
      : process.env.STAFF_NOTIFY_EMAILS
        ? { label: "Enquiry alerts", status: "ok", detail: `Sent to ${process.env.STAFF_NOTIFY_EMAILS.split(",").length} address(es) from STAFF_NOTIFY_EMAILS` }
        : { label: "Enquiry alerts", status: "warn", detail: "No recipients: add them in Site settings → Notifications" },
  );

  // Bot protection
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  checks.push(
    !siteKey || !process.env.TURNSTILE_SECRET_KEY
      ? { label: "Bot protection (Turnstile)", status: "error", detail: "Keys are not set: the bot check is skipped" }
      : siteKey === TURNSTILE_TEST_SITE_KEY
        ? { label: "Bot protection (Turnstile)", status: "warn", detail: "Using Cloudflare's test keys (always pass). Use real keys before launch." }
        : { label: "Bot protection (Turnstile)", status: "ok", detail: "Real keys configured" },
  );

  // Rate limiting / auth
  checks.push(
    process.env.HASH_SECRET
      ? { label: "Rate limiting", status: "ok", detail: "HASH_SECRET set" }
      : { label: "Rate limiting", status: "warn", detail: "HASH_SECRET is not set: using a built-in value" },
  );
  checks.push(
    process.env.BETTER_AUTH_SECRET && process.env.BETTER_AUTH_URL
      ? { label: "Staff login", status: "ok", detail: `Base URL ${process.env.BETTER_AUTH_URL}` }
      : { label: "Staff login", status: "error", detail: "BETTER_AUTH_SECRET or BETTER_AUTH_URL is not set" },
  );

  const variant = { ok: "mint", warn: "cream", error: "error" } as const;
  const label = { ok: "OK", warn: "Check", error: "Problem" } as const;

  return (
    <>
      <PageHeader title="System" description="Technical health of the website. Super admins only." />
      <Panel title="Health checks">
        <ul className="flex flex-col divide-y divide-[#EEEAE0]">
          {checks.map((c) => (
            <li key={c.label} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
              <span>
                <strong className="block text-heading">{c.label}</strong>
                <span className="text-muted">{c.detail}</span>
              </span>
              <Badge variant={variant[c.status]}>{label[c.status]}</Badge>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Numbers">
        <p className="text-sm text-muted">
          {staffCount} staff accounts · {inquiryCount} enquiries · environment: {process.env.VERCEL_ENV ?? process.env.NODE_ENV}
        </p>
      </Panel>
      <Panel title="Coming in Phase 7">
        <p className="text-sm text-muted">Retention period setting, manual clean-up, maintenance mode and cache clearing.</p>
      </Panel>
    </>
  );
}
