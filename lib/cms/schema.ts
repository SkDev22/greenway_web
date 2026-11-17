import { z } from "zod";

/*
 * Phase 6 content: promotions (popup + top banner), testimonials, team, FAQs.
 * Shared by the admin forms (validation) and the public site.
 */

const link = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "Use a page on this site (starting with /) or a full https:// link");

/** An uploaded image (Admin → upload). Served from /media/<id>. */
export const imageRefSchema = z.object({
  id: z.uuid(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().trim().max(150),
});
export type ImageRef = z.infer<typeof imageRefSchema>;
export const mediaUrl = (id: string) => `/media/${id}`;

/* ---------- Promotions ---------- */

export const PROMO_PAGES = ["home", "all"] as const;
export const PROMO_FREQUENCIES = ["every_visit", "once_per_day", "once_per_session"] as const;
export const FREQUENCY_LABELS: Record<(typeof PROMO_FREQUENCIES)[number], string> = {
  every_visit: "Every visit",
  once_per_day: "Once a day",
  once_per_session: "Once per browser session",
};

export const popupContentSchema = z.object({
  eyebrow: z.string().trim().max(40),
  title: z.string().trim().min(3, "Write a heading").max(60),
  /** Second line of the heading, in green (optional) */
  titleAccent: z.string().trim().max(40),
  text: z.string().trim().max(300),
  /** Adds the live "Next batch starts … · seats left" line from Admin → IELTS */
  showIeltsBatch: z.boolean(),
  bullets: z.array(z.object({ title: z.string().trim().min(1, "Write the point").max(40), desc: z.string().trim().max(60) })).max(4, "Use at most four points"),
  showPhone: z.boolean(),
  phoneLabel: z.string().trim().max(40),
  ctaLabel: z.string().trim().max(30),
  ctaHref: link,
  /** Left panel (desktop): "default" = graduate photo, "custom" = uploaded image, "none" = green brand panel */
  imageMode: z.enum(["default", "custom", "none"]),
  image: imageRefSchema.nullable(),
  panelEyebrow: z.string().trim().max(40),
  panelTitle: z.string().trim().max(60),
  panelText: z.string().trim().max(140),
}).refine((c) => c.imageMode !== "custom" || c.image, { message: "Upload an image, or choose another picture option", path: ["image"] })
  .refine((c) => !c.ctaLabel || c.ctaHref, { message: "Add a link for the button", path: ["ctaHref"] });
export type PopupContent = z.infer<typeof popupContentSchema>;

export const bannerContentSchema = z.object({
  text: z.string().trim().min(3, "Write the message").max(140, "Keep it under 140 characters"),
  linkLabel: z.string().trim().max(30),
  linkHref: link,
  tone: z.enum(["deep", "gold"]),
}).refine((c) => !c.linkLabel || c.linkHref, { message: "Add a link", path: ["linkHref"] });
export type BannerContent = z.infer<typeof bannerContentSchema>;

const promoBase = {
  name: z.string().trim().min(2, "Give it a name staff will recognise").max(80),
  enabled: z.boolean(),
  /** ISO date-time strings (Sri Lanka time chosen in the form); null = no limit */
  startsAt: z.string().datetime({ offset: true }).nullable(),
  endsAt: z.string().datetime({ offset: true }).nullable(),
  pages: z.enum(PROMO_PAGES),
};

export const promotionInputSchema = z
  .discriminatedUnion("kind", [
    z.object({ kind: z.literal("popup"), ...promoBase, frequency: z.enum(PROMO_FREQUENCIES), content: popupContentSchema }),
    z.object({ kind: z.literal("banner"), ...promoBase, frequency: z.enum(PROMO_FREQUENCIES), content: bannerContentSchema }),
  ])
  .refine((p) => !p.startsAt || !p.endsAt || p.endsAt > p.startsAt, { message: "The end must be after the start", path: ["endsAt"] });
export type PromotionInput = z.infer<typeof promotionInputSchema>;

/** What the public site receives (no staff-only fields). */
export type PublicPromotion =
  | { id: string; kind: "popup"; version: number; startsAt: string | null; endsAt: string | null; pages: "home" | "all"; frequency: (typeof PROMO_FREQUENCIES)[number]; content: PopupContent }
  | { id: string; kind: "banner"; version: number; startsAt: string | null; endsAt: string | null; pages: "home" | "all"; frequency: (typeof PROMO_FREQUENCIES)[number]; content: BannerContent };

/** The popup the site showed before Phase 6: used until staff create their first promotion. */
export const DEFAULT_POPUP_CONTENT: PopupContent = {
  eyebrow: "New Batch Registration",
  title: "IELTS Preparation",
  titleAccent: "Classes",
  text: "Achieve your target IELTS score with professional training, individual guidance and comprehensive exam preparation.",
  showIeltsBatch: true,
  bullets: [
    { title: "Professional IELTS Trainers", desc: "Learn with experienced instructors" },
    { title: "Complete IELTS Preparation", desc: "Listening, Reading, Writing & Speaking" },
    { title: "Mock Examinations", desc: "Practice tests and individual feedback" },
    { title: "Limited Seats Available", desc: "Register early to secure your place" },
  ],
  showPhone: true,
  phoneLabel: "Call for registration",
  ctaLabel: "Contact us",
  ctaHref: "/contact?service=IELTS%20Preparation",
  imageMode: "default",
  image: null,
  panelEyebrow: "Greenway Visa Center",
  panelTitle: "Your International Journey Starts Here",
  panelText: "Professional guidance for your international education journey.",
};

export const DEFAULT_PROMOTION: PublicPromotion = {
  id: "default-ielts-popup",
  kind: "popup",
  version: 1,
  startsAt: null,
  endsAt: null,
  pages: "home",
  frequency: "once_per_day",
  content: DEFAULT_POPUP_CONTENT,
};

export const DEFAULT_BANNER_CONTENT: BannerContent = { text: "", linkLabel: "", linkHref: "", tone: "deep" };

/* ---------- Testimonials, team, FAQs ---------- */

export const testimonialSchema = z
  .object({
    quote: z.string().trim().min(20, "Use the person's own words (at least a sentence)").max(500, "Keep it under 500 characters"),
    name: z.string().trim().min(2, "Name or initials").max(60),
    destination: z.string().trim().max(40),
    visa: z.string().trim().max(40),
    photo: imageRefSchema.nullable(),
    permission: z.boolean(),
    published: z.boolean(),
  })
  .refine((t) => !t.published || t.permission, { message: "Tick “Written permission received” before publishing", path: ["permission"] });
export type TestimonialInput = z.infer<typeof testimonialSchema>;

export const teamMemberSchema = z.object({
  name: z.string().trim().min(2, "Enter their name").max(60),
  role: z.string().trim().min(2, "Enter their role").max(60),
  bio: z.string().trim().max(240, "Keep it under 240 characters"),
  photo: imageRefSchema.nullable(),
  visible: z.boolean(),
});
export type TeamMemberInput = z.infer<typeof teamMemberSchema>;

export const faqSchema = z.object({
  question: z.string().trim().min(5, "Write the question").max(160),
  answer: z.string().trim().min(5, "Write the answer").max(800, "Keep it under 800 characters"),
  visible: z.boolean(),
});
export type FaqInput = z.infer<typeof faqSchema>;

export type PublicTestimonial = { id: string; quote: string; name: string; destination: string; visa: string; photo: ImageRef | null };
export type PublicTeamMember = { id: string; name: string; role: string; bio: string; photo: ImageRef | null };
export type PublicFaq = { id: string; question: string; answer: string };
