"use server";

import { z } from "zod";
import { saveInquiry } from "@/lib/inquiries";
import { contactMethods, enquiryServices } from "@/lib/site";

const phoneSchema = z
  .string()
  .trim()
  .refine((v) => v.replace(/\D/g, "").length === 10, "Enter a 10-digit number, e.g. 077 123 4567");

/* ---------- Contact enquiry ---------- */

const enquirySchema = z.object({
  name: z.string().trim().min(1, "Enter your name"),
  phone: phoneSchema,
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email, e.g. you@example.com")]),
  service: z.enum(enquiryServices, { message: "Choose a service" }),
  method: z.enum(contactMethods),
  message: z.string().trim().max(2000).optional(),
  consent: z.literal("on", { message: "Please agree so we can contact you" }),
});

export type EnquiryField = keyof z.infer<typeof enquirySchema>;
export type EnquiryValues = Partial<Record<EnquiryField, string>>;

export type EnquiryState =
  | { status: "idle" }
  | { status: "error"; errors: Partial<Record<EnquiryField, string>>; values: EnquiryValues }
  | { status: "server-error"; values: EnquiryValues }
  | { status: "success"; ref: string };

export async function submitEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  const values: EnquiryValues = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    service: String(formData.get("service") ?? ""),
    method: String(formData.get("method") ?? "WhatsApp"),
    message: String(formData.get("message") ?? ""),
    consent: formData.get("consent") ? "on" : "",
  };

  const parsed = enquirySchema.safeParse(values);
  if (!parsed.success) {
    const errors: Partial<Record<EnquiryField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as EnquiryField;
      errors[key] ??= issue.message;
    }
    return { status: "error", errors, values };
  }

  try {
    const { ref } = await saveInquiry({
      source: values.service === "IELTS Preparation" ? "IELTS" : "Contact",
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email || undefined,
      service: parsed.data.service,
      method: parsed.data.method,
      message: parsed.data.message,
    });
    return { status: "success", ref };
  } catch {
    return { status: "server-error", values };
  }
}

/* ---------- Eligibility check ---------- */

const eligibilitySchema = z
  .object({
    name: z.string().trim().max(120).optional(),
    phone: phoneSchema,
    email: z.string().trim().optional(),
    method: z.enum(["WhatsApp", "Call", "Email"]),
    answers: z.record(z.string(), z.string()),
  })
  // An email address is required when the visitor asks to be contacted by email
  .refine((d) => d.method !== "Email" || z.string().email().safeParse(d.email ?? "").success, {
    message: "Enter a valid email, e.g. you@example.com",
    path: ["email"],
  });

export type EligibilityResult = { ok: true; ref: string } | { ok: false; error: string };

export async function submitEligibility(input: z.input<typeof eligibilitySchema>): Promise<EligibilityResult> {
  const parsed = eligibilitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your details" };
  try {
    const { answers } = parsed.data;
    const { ref } = await saveInquiry({
      source: "Eligibility",
      name: parsed.data.name || "Eligibility check",
      phone: parsed.data.phone,
      email: parsed.data.email || undefined,
      service: [answers.goal, answers.dest].filter(Boolean).join(" · "),
      method: parsed.data.method,
      answers,
    });
    return { ok: true, ref };
  } catch {
    return { ok: false, error: "We couldn't send your result. Please try again or WhatsApp us." };
  }
}

/* ---------- Newsletter ---------- */

export type NewsletterState =
  | { status: "idle" }
  | { status: "error"; message: string; email: string }
  | { status: "success" };

export async function subscribeNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!z.string().email().safeParse(email).success) {
    return { status: "error", message: "Enter a valid email address, e.g. you@example.com", email };
  }
  // TODO: add to your mailing list provider.
  console.info("[newsletter]", email);
  return { status: "success" };
}
