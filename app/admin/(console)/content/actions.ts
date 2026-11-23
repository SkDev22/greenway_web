"use server";

import { revalidatePath } from "next/cache";
import { asc, count, eq } from "drizzle-orm";
import { z } from "zod";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth-guard";
import { BUILT_IN_FAQS, markContentManaged } from "@/lib/cms";
import { faqSchema, teamMemberSchema, testimonialSchema, type FaqInput, type TeamMemberInput, type TestimonialInput } from "@/lib/cms/schema";
import { db } from "@/lib/db";
import { faqs, teamMembers, testimonials } from "@/lib/db/schema";
import { deleteMediaIfUnused } from "@/lib/media";
import { refreshPublicSite } from "@/lib/settings/refresh";

/* Admin → Website content: testimonials, team and FAQs. */

export type ContentResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function run(fn: (actor: StaffUser) => Promise<ContentResult>): Promise<ContentResult> {
  try {
    const actor = await assertPermission("content.manage");
    const r = await fn(actor);
    if (r.ok) {
      refreshPublicSite("content");
      revalidatePath("/admin/content");
    }
    return r;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[content]", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

function invalid(error: z.ZodError): ContentResult {
  const fieldErrors: Record<string, string> = {};
  for (const i of error.issues) fieldErrors[i.path.join(".")] ??= i.message;
  return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
}

const TABLES = { testimonial: testimonials, team: teamMembers, faq: faqs } as const;
type Kind = keyof typeof TABLES;
const LABEL: Record<Kind, string> = { testimonial: "testimonial", team: "team member", faq: "FAQ" };

async function nextSortOrder(kind: Kind) {
  const t = TABLES[kind];
  const [{ n }] = await db.select({ n: count() }).from(t);
  return n;
}

/* ---------- Save ---------- */

export async function saveTestimonial(id: string | null, input: TestimonialInput): Promise<ContentResult> {
  return run(async (actor) => {
    const parsed = testimonialSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const d = parsed.data;
    if (id) {
      const [old] = await db.select({ photo: testimonials.photo }).from(testimonials).where(eq(testimonials.id, z.uuid().parse(id))).limit(1);
      if (!old) return { ok: false, error: "This testimonial no longer exists." };
      await db.update(testimonials).set(d).where(eq(testimonials.id, id));
      if (old.photo?.id !== d.photo?.id) await deleteMediaIfUnused(old.photo?.id);
    } else {
      await db.insert(testimonials).values({ ...d, sortOrder: await nextSortOrder("testimonial") });
    }
    await logActivity({ actorId: actor.id, action: "content.testimonial", summary: `${id ? "Updated" : "Added"} testimonial from ${d.name}${d.published ? "" : " (hidden)"}`, entityType: "testimonial", entityId: id ?? undefined });
    return { ok: true };
  });
}

export async function saveTeamMember(id: string | null, input: TeamMemberInput): Promise<ContentResult> {
  return run(async (actor) => {
    const parsed = teamMemberSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const d = parsed.data;
    if (id) {
      const [old] = await db.select({ photo: teamMembers.photo }).from(teamMembers).where(eq(teamMembers.id, z.uuid().parse(id))).limit(1);
      if (!old) return { ok: false, error: "This team member no longer exists." };
      await db.update(teamMembers).set(d).where(eq(teamMembers.id, id));
      if (old.photo?.id !== d.photo?.id) await deleteMediaIfUnused(old.photo?.id);
    } else {
      await db.insert(teamMembers).values({ ...d, sortOrder: await nextSortOrder("team") });
    }
    await logActivity({ actorId: actor.id, action: "content.team", summary: `${id ? "Updated" : "Added"} team member ${d.name}${d.visible ? "" : " (hidden)"}`, entityType: "team_member", entityId: id ?? undefined });
    return { ok: true };
  });
}

export async function saveFaq(id: string | null, input: FaqInput): Promise<ContentResult> {
  return run(async (actor) => {
    const parsed = faqSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const d = parsed.data;
    if (id) await db.update(faqs).set(d).where(eq(faqs.id, z.uuid().parse(id)));
    else {
      await markContentManaged("faqs"); // from now on the built-in FAQs never come back
      await db.insert(faqs).values({ ...d, sortOrder: await nextSortOrder("faq") });
    }
    await logActivity({ actorId: actor.id, action: "content.faq", summary: `${id ? "Updated" : "Added"} FAQ “${d.question.slice(0, 60)}”`, entityType: "faq", entityId: id ?? undefined });
    return { ok: true };
  });
}

/** Copies the built-in FAQs into the database so they can be edited (one time). */
export async function importBuiltInFaqs(): Promise<ContentResult> {
  return run(async (actor) => {
    const [{ n }] = await db.select({ n: count() }).from(faqs);
    if (n > 0) return { ok: false, error: "FAQs have already been added." };
    await markContentManaged("faqs");
    await db.insert(faqs).values(BUILT_IN_FAQS.map((f, i) => ({ question: f.question, answer: f.answer, visible: true, sortOrder: i })));
    await logActivity({ actorId: actor.id, action: "content.faq_import", summary: `Copied ${BUILT_IN_FAQS.length} built-in FAQs into the editor`, entityType: "faq" });
    return { ok: true };
  });
}

/* ---------- Show / hide, reorder, delete ---------- */

export async function setVisible(kind: Kind, id: string, visible: boolean): Promise<ContentResult> {
  return run(async (actor) => {
    z.uuid().parse(id);
    if (kind === "testimonial") {
      const [t] = await db.select({ permission: testimonials.permission, name: testimonials.name }).from(testimonials).where(eq(testimonials.id, id)).limit(1);
      if (!t) return { ok: false, error: "This testimonial no longer exists." };
      if (visible && !t.permission) return { ok: false, error: `Tick “Written permission received” for ${t.name} before publishing.` };
      await db.update(testimonials).set({ published: visible }).where(eq(testimonials.id, id));
    } else if (kind === "team") {
      await db.update(teamMembers).set({ visible }).where(eq(teamMembers.id, id));
    } else {
      await db.update(faqs).set({ visible }).where(eq(faqs.id, id));
    }
    await logActivity({ actorId: actor.id, action: `content.${kind}_${visible ? "show" : "hide"}`, summary: `${visible ? "Published" : "Hid"} a ${LABEL[kind]}`, entityType: kind, entityId: id });
    return { ok: true };
  });
}

export async function moveItem(kind: Kind, id: string, direction: -1 | 1): Promise<ContentResult> {
  return run(async () => {
    const t = TABLES[kind];
    const rows = await db.select({ id: t.id }).from(t).orderBy(asc(t.sortOrder), asc(t.createdAt));
    const i = rows.findIndex((r) => r.id === id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= rows.length) return { ok: true };
    [rows[i], rows[j]] = [rows[j]!, rows[i]!];
    // Renumber the (short) list in one transaction
    await db.batch(rows.map((r, k) => db.update(t).set({ sortOrder: k }).where(eq(t.id, r.id))) as [never, ...never[]]);
    return { ok: true };
  });
}

export async function deleteItem(kind: Kind, id: string): Promise<ContentResult> {
  return run(async (actor) => {
    z.uuid().parse(id);
    let photoId: string | undefined;
    if (kind === "testimonial") {
      const [row] = await db.delete(testimonials).where(eq(testimonials.id, id)).returning({ photo: testimonials.photo });
      photoId = row?.photo?.id;
    } else if (kind === "team") {
      const [row] = await db.delete(teamMembers).where(eq(teamMembers.id, id)).returning({ photo: teamMembers.photo });
      photoId = row?.photo?.id;
    } else {
      // Deleting the last FAQ must hide the section, not bring back the built-in FAQs
      await markContentManaged("faqs");
      await db.delete(faqs).where(eq(faqs.id, id));
    }
    await deleteMediaIfUnused(photoId);
    await logActivity({ actorId: actor.id, action: `content.${kind}_delete`, summary: `Deleted a ${LABEL[kind]}`, entityType: kind, entityId: id });
    return { ok: true };
  });
}
