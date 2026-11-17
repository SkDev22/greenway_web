"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { eligibilityForms } from "@/lib/db/schema";
import { formSchema } from "@/lib/eligibility-form";
import { getVersion } from "@/lib/eligibility-store";
import type { Permission } from "@/lib/roles";
import { refreshPublicSite } from "@/lib/settings/refresh";

/*
 * Admin → Eligibility check. Edits go to a single draft; publishing swaps it in atomically
 * (the previous published version is archived, so it can be restored later).
 */

export type BuilderResult = { ok: true; message?: string } | { ok: false; errors: string[] };

async function run(permission: Permission, fn: (actor: StaffUser) => Promise<BuilderResult>): Promise<BuilderResult> {
  try {
    const actor = await assertPermission(permission);
    const result = await fn(actor);
    revalidatePath("/admin/eligibility");
    return result;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, errors: [e.message] };
    console.error("[eligibility]", e);
    return { ok: false, errors: ["Something went wrong. Please try again."] };
  }
}

async function draftRow() {
  const [d] = await db.select({ id: eligibilityForms.id }).from(eligibilityForms).where(eq(eligibilityForms.status, "draft")).limit(1);
  return d ?? null;
}

export async function saveDraft(config: unknown): Promise<BuilderResult> {
  return run("eligibility.edit", async (actor) => {
    const parsed = formSchema.safeParse(config);
    if (!parsed.success) return { ok: false, errors: [...new Set(parsed.error.issues.map((i) => i.message))] };

    const draft = await draftRow();
    if (draft) await db.update(eligibilityForms).set({ config: parsed.data }).where(eq(eligibilityForms.id, draft.id));
    else await db.insert(eligibilityForms).values({ status: "draft", config: parsed.data, createdBy: actor.id });

    await logActivity({ actorId: actor.id, action: "eligibility.draft_save", summary: "Saved the eligibility check draft", entityType: "eligibility_form" });
    return { ok: true, message: "Draft saved. Use Preview to try it, then Publish." };
  });
}

export async function publishDraft(note: string): Promise<BuilderResult> {
  return run("eligibility.publish", async (actor) => {
    const [draft] = await db.select().from(eligibilityForms).where(eq(eligibilityForms.status, "draft")).limit(1);
    if (!draft) return { ok: false, errors: ["There's no draft to publish. Save your changes first."] };
    const parsed = formSchema.safeParse(draft.config);
    if (!parsed.success) return { ok: false, errors: [...new Set(parsed.error.issues.map((i) => i.message))] };

    const cleanNote = z.string().trim().max(200).parse(note) || null;
    // One transaction: archive the live version, then make the draft live
    await db.batch([
      db.update(eligibilityForms).set({ status: "archived" }).where(eq(eligibilityForms.status, "published")),
      db.update(eligibilityForms).set({ status: "published", publishedAt: new Date(), publishedBy: actor.id, note: cleanNote }).where(eq(eligibilityForms.id, draft.id)),
    ]);
    await logActivity({ actorId: actor.id, action: "eligibility.publish", summary: `Published eligibility check version ${draft.id}${cleanNote ? `: ${cleanNote}` : ""}`, entityType: "eligibility_form", entityId: String(draft.id) });
    refreshPublicSite("eligibility");
    return { ok: true, message: `Version ${draft.id} is now live on the website.` };
  });
}

export async function discardDraft(): Promise<BuilderResult> {
  return run("eligibility.edit", async (actor) => {
    await db.delete(eligibilityForms).where(eq(eligibilityForms.status, "draft"));
    await logActivity({ actorId: actor.id, action: "eligibility.draft_discard", summary: "Discarded the eligibility check draft", entityType: "eligibility_form" });
    return { ok: true, message: "Draft discarded. You're back to the live version." };
  });
}

export async function restoreVersion(id: number): Promise<BuilderResult> {
  return run("eligibility.edit", async (actor) => {
    const version = await getVersion(z.number().int().positive().parse(id));
    if (!version) return { ok: false, errors: ["That version no longer exists."] };
    const parsed = formSchema.safeParse(version.config);
    if (!parsed.success) return { ok: false, errors: ["That version can't be restored (it's no longer valid)."] };

    const draft = await draftRow();
    if (draft) await db.update(eligibilityForms).set({ config: parsed.data }).where(eq(eligibilityForms.id, draft.id));
    else await db.insert(eligibilityForms).values({ status: "draft", config: parsed.data, createdBy: actor.id });
    await logActivity({ actorId: actor.id, action: "eligibility.restore", summary: `Copied eligibility check version ${version.id} into the draft`, entityType: "eligibility_form", entityId: String(version.id) });
    return { ok: true, message: `Version ${version.id} copied into the draft. Check it, then Publish.` };
  });
}
