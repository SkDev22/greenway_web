import "server-only";
import { Resend } from "resend";
import NewInquiryEmail from "@/emails/new-inquiry";
import InquiryReceivedEmail from "@/emails/inquiry-received";
import type { NewInquiry } from "@/lib/inquiries";
import { toE164 } from "@/lib/phone";
import { getSettings } from "@/lib/settings";
import { deriveContact } from "@/lib/settings/schema";

/*
 * Email through Resend. Configured with environment variables (see .env.example):
 *   RESEND_API_KEY       – without it, emails are skipped and logged (the enquiry is still saved)
 *   EMAIL_FROM           – must use a domain verified in Resend. Until the domain is verified,
 *                          use "Greenway Visa Center <onboarding@resend.dev>", which can only
 *                          deliver to the Resend account owner's own address.
 *   EMAIL_REPLY_TO       – where replies to confirmation emails go
 *   STAFF_NOTIFY_EMAILS  – comma-separated fallback; Admin → Site settings → Notifications takes priority
 *   APP_URL              – used for links in emails
 */

const DEFAULT_FROM = "Greenway Visa Center <onboarding@resend.dev>";

let client: Resend | null = null;
function resend() {
  if (!process.env.RESEND_API_KEY) return null;
  client ??= new Resend(process.env.RESEND_API_KEY);
  return client;
}

/** Recipients saved in Admin → Site settings → Notifications, else the STAFF_NOTIFY_EMAILS fallback. */
function staffRecipients(saved: string[]) {
  if (saved.length) return saved;
  return (process.env.STAFF_NOTIFY_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Staff alert + visitor confirmation for a new enquiry. Never throws. */
export async function notifyNewInquiry(i: NewInquiry & { ref: string }) {
  const r = resend();
  if (!r) {
    console.info(`[email] skipped for ${i.ref}: RESEND_API_KEY is not set`);
    return;
  }

  const settings = await getSettings();
  const contact = deriveContact(settings);
  const from = process.env.EMAIL_FROM || DEFAULT_FROM;
  const replyTo = process.env.EMAIL_REPLY_TO || contact.email;
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const staff = staffRecipients(settings.notifications.staffEmails);

  const jobs: Promise<unknown>[] = [];

  if (staff.length) {
    jobs.push(
      r.emails
        .send({
          from,
          to: staff,
          // Staff can press Reply to answer the visitor directly
          replyTo: i.email || replyTo,
          subject: `${i.ref} · ${i.source} · ${i.name} – ${i.service}`,
          react: NewInquiryEmail({ ...i, phoneE164: toE164(i.phone), adminUrl: `${appUrl}/admin/inquiries?ref=${i.ref}` }),
        })
        .then(({ error }) => error && console.error(`[email] staff alert for ${i.ref} failed:`, error)),
    );
  } else {
    console.warn(`[email] no staff alert for ${i.ref}: no recipients in Site settings → Notifications or STAFF_NOTIFY_EMAILS`);
  }

  if (i.email) {
    jobs.push(
      r.emails
        .send({
          from,
          to: i.email,
          replyTo,
          subject: `We've received your enquiry (${i.ref})`,
          react: InquiryReceivedEmail({ name: i.name, ref: i.ref, method: i.method, contact }),
        })
        .then(({ error }) => error && console.error(`[email] confirmation for ${i.ref} failed:`, error)),
    );
  }

  const results = await Promise.allSettled(jobs);
  for (const res of results) if (res.status === "rejected") console.error(`[email] ${i.ref}:`, res.reason);
}
