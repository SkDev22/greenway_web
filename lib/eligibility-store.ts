import "server-only";
import { unstable_cache } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { eligibilityForms } from "@/lib/db/schema";
import { DEFAULT_FORM, formSchema, type FormConfig } from "@/lib/eligibility-form";

/*
 * Published / draft versions of the eligibility check.
 * The public form reads the published version through a tagged cache ("eligibility");
 * publishing calls refreshPublicSite("eligibility"). Version 0 = the built-in default form.
 */

export const ELIGIBILITY_TAG = "eligibility";

export type PublishedForm = { version: number; config: FormConfig };

async function loadPublished(): Promise<PublishedForm> {
  const [row] = await db.select({ id: eligibilityForms.id, config: eligibilityForms.config }).from(eligibilityForms).where(eq(eligibilityForms.status, "published")).limit(1);
  if (!row) return { version: 0, config: DEFAULT_FORM };
  const parsed = formSchema.safeParse(row.config);
  if (!parsed.success) {
    console.error(`[eligibility] published version ${row.id} is invalid; using the default form`, parsed.error.issues[0]);
    return { version: 0, config: DEFAULT_FORM };
  }
  return { version: row.id, config: parsed.data };
}

const readPublished = unstable_cache(loadPublished, ["eligibility-published-v1"], { tags: [ELIGIBILITY_TAG], revalidate: 60 * 60 * 24 });

export async function getPublishedForm(): Promise<PublishedForm> {
  try {
    return await readPublished();
  } catch (e) {
    console.error("[eligibility] database unavailable; using the default form", e);
    return { version: 0, config: DEFAULT_FORM };
  }
}

/** Uncached, for the server action that checks submissions against what's really live. */
export const getPublishedFormFresh = loadPublished;

/** The draft if there is one, otherwise a copy of the published form (not yet saved). */
export async function loadDraft(): Promise<{ draftId: number | null; config: FormConfig; updatedAt: Date | null; publishedVersion: number }> {
  const [draft] = await db.select().from(eligibilityForms).where(eq(eligibilityForms.status, "draft")).limit(1);
  const published = await loadPublished();
  if (draft) {
    const parsed = formSchema.safeParse(draft.config);
    return { draftId: draft.id, config: parsed.success ? parsed.data : (draft.config as FormConfig), updatedAt: draft.updatedAt, publishedVersion: published.version };
  }
  return { draftId: null, config: published.config, updatedAt: null, publishedVersion: published.version };
}

export async function listVersions() {
  return db
    .select({
      id: eligibilityForms.id,
      status: eligibilityForms.status,
      note: eligibilityForms.note,
      createdAt: eligibilityForms.createdAt,
      updatedAt: eligibilityForms.updatedAt,
      publishedAt: eligibilityForms.publishedAt,
      publishedByName: user.name,
    })
    .from(eligibilityForms)
    .leftJoin(user, eq(user.id, eligibilityForms.publishedBy))
    .orderBy(desc(eligibilityForms.id))
    .limit(50);
}

export async function getVersion(id: number) {
  const [row] = await db.select().from(eligibilityForms).where(eq(eligibilityForms.id, id)).limit(1);
  return row ?? null;
}
