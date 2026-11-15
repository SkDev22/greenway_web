import "server-only";

export type InquirySource = "Contact" | "Eligibility" | "Booking" | "IELTS";

export type NewInquiry = {
  source: InquirySource;
  name: string;
  phone: string;
  email?: string;
  service: string;
  method: string;
  message?: string;
  answers?: Record<string, string>;
};

/**
 * Persist an inquiry and notify staff.
 * TODO: replace with your database (e.g. Postgres via Drizzle/Prisma) and an
 * email/WhatsApp notification. Throwing here shows the form's "couldn't send" state.
 */
export async function saveInquiry(inquiry: NewInquiry): Promise<{ ref: string }> {
  const ref = `GVC-${Math.floor(1000 + Math.random() * 9000)}`;
  console.info("[inquiry]", ref, inquiry);
  return { ref };
}
