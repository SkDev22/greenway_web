import "server-only";
import { unstable_cache } from "next/cache";
import { asc, count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { faqs, promotions, teamMembers, testimonials } from "@/lib/db/schema";
import { faqs as DEFAULT_FAQS } from "@/lib/site";
import { DEFAULT_PROMOTION, type PublicFaq, type PublicPromotion, type PublicTeamMember, type PublicTestimonial } from "./schema";

/*
 * Cached reads for Phase 6 content (tags "promotions" and "content"; admin saves refresh them).
 * Promotions are sent with their start/end times and the browser decides what's live right now,
 * so scheduled popups switch on and off on time even though pages are cached.
 */

const TAG_PROMOTIONS = "promotions";
const TAG_CONTENT = "content";

const readPromotions = unstable_cache(
  async (): Promise<PublicPromotion[]> => {
    const [{ n }] = await db.select({ n: count() }).from(promotions);
    // Until staff create their first promotion, keep showing the original IELTS popup
    if (n === 0) return [DEFAULT_PROMOTION];
    const rows = await db
      .select()
      .from(promotions)
      .where(eq(promotions.enabled, true))
      .orderBy(asc(promotions.createdAt));
    const now = new Date();
    return rows
      .filter((r) => !r.endsAt || r.endsAt > now)
      .map((r) => ({
        id: r.id,
        kind: r.kind,
        version: r.updatedAt.getTime(),
        startsAt: r.startsAt?.toISOString() ?? null,
        endsAt: r.endsAt?.toISOString() ?? null,
        pages: r.pages,
        frequency: r.frequency,
        content: r.content,
      })) as PublicPromotion[];
  },
  ["promotions-v1"],
  { tags: [TAG_PROMOTIONS], revalidate: 60 * 60 },
);

export async function getPromotions(): Promise<PublicPromotion[]> {
  try {
    return await readPromotions();
  } catch (e) {
    console.error("[content] promotions unavailable", e);
    return [DEFAULT_PROMOTION];
  }
}

const readTestimonials = unstable_cache(
  async (): Promise<PublicTestimonial[]> =>
    db
      .select({ id: testimonials.id, quote: testimonials.quote, name: testimonials.name, destination: testimonials.destination, visa: testimonials.visa, photo: testimonials.photo })
      .from(testimonials)
      .where(eq(testimonials.published, true))
      .orderBy(asc(testimonials.sortOrder), asc(testimonials.createdAt)),
  ["testimonials-v1"],
  { tags: [TAG_CONTENT], revalidate: 60 * 60 * 24 },
);

export async function getTestimonials(): Promise<PublicTestimonial[]> {
  try {
    return await readTestimonials();
  } catch (e) {
    console.error("[content] testimonials unavailable", e);
    return [];
  }
}

const readTeam = unstable_cache(
  async (): Promise<PublicTeamMember[]> =>
    db
      .select({ id: teamMembers.id, name: teamMembers.name, role: teamMembers.role, bio: teamMembers.bio, photo: teamMembers.photo })
      .from(teamMembers)
      .where(eq(teamMembers.visible, true))
      .orderBy(asc(teamMembers.sortOrder), asc(teamMembers.createdAt)),
  ["team-v1"],
  { tags: [TAG_CONTENT], revalidate: 60 * 60 * 24 },
);

export async function getTeam(): Promise<PublicTeamMember[]> {
  try {
    return await readTeam();
  } catch (e) {
    console.error("[content] team unavailable", e);
    return [];
  }
}

/** Built-in FAQs (lib/site.ts) are shown until staff add their own in Admin → Website content. */
export const BUILT_IN_FAQS: PublicFaq[] = DEFAULT_FAQS.map((f, i) => ({ id: `built-in-${i}`, question: f.q, answer: f.a }));

const readFaqs = unstable_cache(
  async (): Promise<PublicFaq[]> => {
    const [{ n }] = await db.select({ n: count() }).from(faqs);
    if (n === 0) return BUILT_IN_FAQS;
    return db
      .select({ id: faqs.id, question: faqs.question, answer: faqs.answer })
      .from(faqs)
      .where(eq(faqs.visible, true))
      .orderBy(asc(faqs.sortOrder), asc(faqs.createdAt));
  },
  ["faqs-v1"],
  { tags: [TAG_CONTENT], revalidate: 60 * 60 * 24 },
);

export async function getFaqs(): Promise<PublicFaq[]> {
  try {
    return await readFaqs();
  } catch (e) {
    console.error("[content] FAQs unavailable", e);
    return BUILT_IN_FAQS;
  }
}

