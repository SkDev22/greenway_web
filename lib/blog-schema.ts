import { z } from "zod";
import { imageRefSchema } from "@/lib/cms/schema";
import { headingId, type Block } from "@/lib/content";

/*
 * Blog articles edited in Admin → Blog. Shared by the console form (validation, preview) and the server.
 * An article body is a list of blocks (lib/content.ts): paragraphs, headings, lists and tip boxes.
 */

export const categories = [
  { slug: "study", label: "Study" },
  { slug: "ielts", label: "IELTS" },
  { slug: "visas", label: "Visas" },
  { slug: "news", label: "News" },
] as const;
export type CategorySlug = (typeof categories)[number]["slug"];
const CATEGORY_SLUGS = categories.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]];

export function categoryLabel(slug: string): string {
  return categories.find((c) => c.slug === slug)?.label ?? slug;
}

export const BLOCK_LABELS: Record<Block["type"], string> = {
  p: "Paragraph",
  h2: "Heading",
  ul: "Bullet list",
  ol: "Numbered list",
  tip: "Tip box",
};

const text = (max: number, empty: string) => z.string().trim().min(1, empty).max(max, `Keep it under ${max} characters`);
const listItems = z
  .array(z.string().trim().max(400, "Keep each point under 400 characters"))
  .transform((items) => items.filter(Boolean))
  .pipe(z.array(z.string()).min(1, "Add at least one point").max(30, "Use at most 30 points"));

export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("p"), text: text(3000, "Write the paragraph, or remove it") }),
  z.object({ type: z.literal("h2"), text: text(120, "Write the heading, or remove it") }),
  z.object({ type: z.literal("ul"), items: listItems }),
  z.object({ type: z.literal("ol"), items: listItems }),
  z.object({ type: z.literal("tip"), title: text(80, "Give the tip a title"), text: text(600, "Write the tip") }),
]);

/** Cover: a photo already on the site (COVER_LIBRARY) or an uploaded one */
export const coverSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("library"), key: z.string().min(1).max(60) }),
  z.object({ kind: z.literal("upload"), image: imageRefSchema }),
]);
export type CoverInput = z.infer<typeof coverSchema>;

/** Web address of an article: lowercase letters, numbers and hyphens */
export function slugify(title: string): string {
  return headingId(title).slice(0, 80).replace(/-+$/, "");
}

export const POST_STATUSES = ["draft", "published"] as const;

export const blogPostInputSchema = z
  .object({
    title: text(120, "Write a title"),
    slug: z
      .string()
      .trim()
      .min(3, "The web address needs at least 3 characters")
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only (e.g. ielts-tips-2027)"),
    excerpt: text(300, "Write a short summary (shown on the article cards and in Google)"),
    category: z.enum(CATEGORY_SLUGS, { error: "Choose a category" }),
    author: text(80, "Add the author"),
    /** YYYY-MM-DD, shown on the article. A published article with a future date appears on that day. */
    publishedOn: z.iso.date({ error: "Choose a date" }),
    status: z.enum(POST_STATUSES),
    cover: coverSchema,
    /** CSS object-position, e.g. "center 30%"; which part of the photo stays in view */
    coverPosition: z
      .string()
      .trim()
      .regex(/^(?:center|top|bottom|left|right|\d{1,3}%)(?: (?:center|top|bottom|left|right|\d{1,3}%))?$/, "Choose which part of the photo to show"),
    body: z.array(blockSchema).min(1, "Add at least one paragraph").max(150, "That's a very long article: split it in two"),
  })
  .refine((p) => p.status === "draft" || p.body.some((b) => b.type === "p"), {
    message: "A published article needs at least one paragraph",
    path: ["body"],
  });
export type BlogPostInput = z.input<typeof blogPostInputSchema>;
export type BlogPostData = z.output<typeof blogPostInputSchema>;

export const COVER_POSITIONS: { value: string; label: string }[] = [
  { value: "center top", label: "Top" },
  { value: "center 30%", label: "Upper middle" },
  { value: "center", label: "Middle" },
  { value: "center 70%", label: "Lower middle" },
  { value: "center bottom", label: "Bottom" },
];

/** Rough reading time at 200 words a minute */
export function readMinutes(body: Block[]): number {
  const words = body
    .map((b) => (b.type === "ul" || b.type === "ol" ? b.items.join(" ") : b.type === "tip" ? `${b.title} ${b.text}` : b.text))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}
