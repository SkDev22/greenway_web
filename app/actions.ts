"use server";

import { z } from "zod";
import { findBookableBatch, saveInquiry, tooManyFromPhone, type InquiryMethod } from "@/lib/inquiries";
import { allowRequest, clientIp, verifyTurnstile } from "@/lib/spam";
import { contactMethods, enquiryServices } from "@/lib/site";
import type { FormMessageCode } from "@/lib/form-messages";
import { answerSnapshot, resolveForm, resultFor, type ShownResult } from "@/lib/eligibility-form";
import { getPublishedFormFresh } from "@/lib/eligibility-store";
import { subscribe } from "@/lib/newsletter";
import { formsPaused } from "@/lib/system";
import { isLkPhone } from "@/lib/phone";

/*
 * Public form actions. Every action runs, in order:
 *   honeypot → field validation → rate limit (per IP) → Turnstile → per-phone limit → save
 * Errors are returned as codes (lib/form-messages.ts), never as English sentences,
 * so forms can show them in any language later.
 */

/** Name of the hidden honeypot field in every public form. Bots tend to fill it; people never see it. */
const HONEYPOT = "company";

/** A fake reference for bots caught by the honeypot: they see "success", nothing is saved. */
const fakeRef = () => `GVC-${Math.floor(1000 + Math.random() * 9000)}`;

const phoneSchema = z.string().trim().refine(isLkPhone, "phoneInvalid");

/** The contact form shows "Phone call"; the database stores "Call". */
const METHOD_FROM_LABEL: Record<(typeof contactMethods)[number], InquiryMethod> = {
  WhatsApp: "WhatsApp",
  "Phone call": "Call",
  Email: "Email",
};

/* ---------- Contact enquiry ---------- */

const enquirySchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(120, "nameRequired"),
  phone: phoneSchema,
  email: z.union([z.literal(""), z.string().trim().email("emailInvalid")]),
  service: z.enum(enquiryServices, { message: "serviceRequired" }),
  method: z.enum(contactMethods),
  message: z.string().trim().max(2000, "messageTooLong").optional(),
  consent: z.literal("on", { message: "consentRequired" }),
  /** IELTS batch chosen on the form (empty = not sure yet) */
  ieltsBatch: z.union([z.literal(""), z.uuid()]).optional(),
});

export type EnquiryField = keyof z.infer<typeof enquirySchema>;
export type EnquiryValues = Partial<Record<EnquiryField, string>>;

export type EnquiryState =
  | { status: "idle" }
  | { status: "error"; errors: Partial<Record<EnquiryField, FormMessageCode>>; values: EnquiryValues }
  | { status: "server-error"; code: FormMessageCode; values: EnquiryValues }
  | { status: "success"; ref: string };

export async function submitEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  if (formData.get(HONEYPOT)) return { status: "success", ref: fakeRef() };

  const values: EnquiryValues = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    service: String(formData.get("service") ?? ""),
    method: String(formData.get("method") ?? "WhatsApp"),
    message: String(formData.get("message") ?? ""),
    consent: formData.get("consent") ? "on" : "",
    ieltsBatch: String(formData.get("ieltsBatch") ?? ""),
  };

  const parsed = enquirySchema.safeParse(values);
  if (!parsed.success) {
    const errors: Partial<Record<EnquiryField, FormMessageCode>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as EnquiryField;
      errors[key] ??= issue.message as FormMessageCode;
    }
    return { status: "error", errors, values };
  }
  const data = parsed.data;
  if (await formsPaused()) return { status: "server-error", code: "maintenance", values };

  try {
    const ip = await clientIp();
    if (!(await allowRequest("enquiry", ip))) return { status: "server-error", code: "tooManyRequests", values };
    if (!(await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? ""), ip))) {
      return { status: "server-error", code: "verificationFailed", values };
    }
    if (await tooManyFromPhone(data.phone)) return { status: "server-error", code: "tooManyRequests", values };

    // Only accept a batch that is still open; otherwise save the enquiry without one
    const batch = data.service === "IELTS Preparation" && data.ieltsBatch ? await findBookableBatch(data.ieltsBatch) : null;

    const { ref } = await saveInquiry({
      source: data.service === "IELTS Preparation" ? "IELTS" : "Contact",
      name: data.name,
      phone: data.phone,
      email: data.email || undefined,
      service: batch ? `${data.service} · ${batch.name}` : data.service,
      ieltsBatchId: batch?.id,
      method: METHOD_FROM_LABEL[data.method],
      message: data.message,
      consent: true, // the consent checkbox is required by the schema
    });
    return { status: "success", ref };
  } catch (e) {
    console.error("[submitEnquiry]", e);
    return { status: "server-error", code: "sendFailed", values };
  }
}

/* ---------- Eligibility check ---------- */

const eligibilitySchema = z
  .object({
    name: z.string().trim().max(120).optional(),
    phone: phoneSchema,
    email: z.string().trim().optional(),
    method: z.enum(["WhatsApp", "Call", "Email"]),
    /** questionId → optionId, checked against the published form below */
    answers: z.record(z.string().max(40), z.string().max(40)),
    /** Form version the visitor filled in (0 = built-in default) */
    formVersion: z.number().int().min(0),
    turnstileToken: z.string().optional(),
    [HONEYPOT]: z.string().optional(),
  })
  // An email address is required when the visitor asks to be contacted by email
  .refine((d) => d.method !== "Email" || z.string().email().safeParse(d.email ?? "").success, {
    message: "emailInvalid",
    path: ["email"],
  });

export type EligibilityInput = z.input<typeof eligibilitySchema>;
export type EligibilityResult = { ok: true; ref: string; result: ShownResult } | { ok: false; code: FormMessageCode };

export async function submitEligibility(input: EligibilityInput): Promise<EligibilityResult> {
  if (input[HONEYPOT]) return { ok: true, ref: fakeRef(), result: { name: "", tone: "neutral", title: "Thank you", message: "A consultant will be in touch.", ctaLabel: "", ctaHref: "" } };

  const parsed = eligibilitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: (parsed.error.issues[0]?.message as FormMessageCode) ?? "checkDetails" };
  const data = parsed.data;
  if (await formsPaused()) return { ok: false, code: "maintenance" };

  try {
    // Check the answers against what's live now (never trust the browser's result)
    const form = await getPublishedFormFresh();
    if (form.version !== data.formVersion) return { ok: false, code: "formChanged" };
    const { shown, answers } = resolveForm(form.config, data.answers);
    if (shown.some((q) => !answers[q.id])) return { ok: false, code: "checkDetails" };
    const result = resultFor(form.config, answers);

    const ip = await clientIp();
    if (!(await allowRequest("eligibility", ip))) return { ok: false, code: "tooManyRequests" };
    if (!(await verifyTurnstile(data.turnstileToken, ip))) return { ok: false, code: "verificationFailed" };
    if (await tooManyFromPhone(data.phone)) return { ok: false, code: "tooManyRequests" };

    const { ref } = await saveInquiry({
      source: "Eligibility",
      name: data.name || "Eligibility check",
      phone: data.phone,
      email: data.method === "Email" ? data.email : undefined,
      // Shown in the inbox list, e.g. "Student Visa – Japan"
      service: result.title.slice(0, 120),
      method: data.method,
      // Readable copy ({ "Destination": "Japan" }) so old enquiries stay clear after the form changes
      answers: answerSnapshot(form.config, answers),
      eligibilityResult: result.name,
      eligibilityVersion: form.version,
      consent: true, // consent wording is shown next to the submit button
    });
    return { ok: true, ref, result };
  } catch (e) {
    console.error("[submitEligibility]", e);
    return { ok: false, code: "sendFailed" };
  }
}

/* ---------- Newsletter ---------- */

export type NewsletterState =
  | { status: "idle" }
  | { status: "error"; code: FormMessageCode; email: string }
  | { status: "success" };

export async function subscribeNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  if (formData.get(HONEYPOT)) return { status: "success" };
  if (await formsPaused()) return { status: "error", code: "maintenance", email: String(formData.get("email") ?? "") };

  const email = String(formData.get("email") ?? "").trim();
  if (!z.string().email().safeParse(email).success) return { status: "error", code: "emailInvalid", email };

  try {
    if (!(await allowRequest("newsletter", await clientIp()))) return { status: "error", code: "tooManyRequests", email };
    // Double opt-in: saved as "pending" and a confirmation email is sent (lib/newsletter.ts)
    await subscribe(email, "footer");
  } catch (e) {
    console.error("[subscribeNewsletter]", e);
    return { status: "error", code: "sendFailed", email };
  }
  // Same reply whether or not the address was already subscribed
  return { status: "success" };
}
