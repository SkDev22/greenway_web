import "server-only";
import { after } from "next/server";
import { and, count, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { ieltsBatches, inquiries, inquiryEvents } from "@/lib/db/schema";
import { todayInColombo } from "@/lib/ielts";
import type { StoredAnswers } from "@/lib/eligibility";
import { notifyNewInquiry } from "@/lib/email";
import { toE164 } from "@/lib/phone";

export type InquirySource = "Contact" | "Eligibility" | "Booking" | "IELTS";
export type InquiryMethod = "WhatsApp" | "Call" | "Email";

export type NewInquiry = {
  source: InquirySource;
  name: string;
  phone: string;
  email?: string;
  service: string;
  method: InquiryMethod;
  message?: string;
  answers?: StoredAnswers;
  /** The visitor agreed to be contacted (consent checkbox or consent wording at submit) */
  consent: boolean;
  locale?: string;
  /** IELTS batch the visitor is interested in (uses no seat until staff register them) */
  ieltsBatchId?: string;
  /** Eligibility check result (internal name) and form version */
  eligibilityResult?: string;
  eligibilityVersion?: number;
};

/** A batch the contact form may mention: registration open and not started (Sri Lanka date). */
export async function findBookableBatch(id: string) {
  const [batch] = await db
    .select({ id: ieltsBatches.id, name: ieltsBatches.name })
    .from(ieltsBatches)
    .where(and(eq(ieltsBatches.id, id), eq(ieltsBatches.registrationOpen, true), gte(ieltsBatches.startsOn, todayInColombo())))
    .limit(1);
  return batch ?? null;
}

/** Max enquiries from one phone number per hour (on top of the per-IP rate limit). */
const MAX_PER_PHONE_PER_HOUR = 3;

export async function tooManyFromPhone(phone: string): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(inquiries)
    .where(and(eq(inquiries.phoneE164, toE164(phone)), gte(inquiries.createdAt, since)));
  return n >= MAX_PER_PHONE_PER_HOUR;
}

/**
 * Store an inquiry and queue the email notifications.
 * Throws if the database write fails; the form then shows "couldn't send"
 * and keeps what the visitor typed so they can try again.
 */
export async function saveInquiry(input: NewInquiry): Promise<{ ref: string }> {
  const [row] = await db
    .insert(inquiries)
    .values({
      source: input.source,
      name: input.name,
      phone: input.phone,
      phoneE164: toE164(input.phone),
      email: input.email || null,
      service: input.service,
      method: input.method,
      message: input.message || null,
      answers: input.answers ?? null,
      locale: input.locale ?? "en",
      ieltsBatchId: input.ieltsBatchId ?? null,
      // Website enquiries only record interest; staff register students (Admin → IELTS)
      ieltsRegistration: input.ieltsBatchId ? "interested" : null,
      eligibilityResult: input.eligibilityResult ?? null,
      eligibilityVersion: input.eligibilityVersion ?? null,
      consentAt: input.consent ? new Date() : null,
    })
    .returning({ id: inquiries.id, ref: inquiries.ref });

  await db.insert(inquiryEvents).values({ inquiryId: row.id, type: "created" });

  // Runs after the response is sent: a slow or failing email never affects the visitor,
  // and the enquiry is already safe in the database.
  after(() => notifyNewInquiry({ ...input, ref: row.ref }));

  return { ref: row.ref };
}
