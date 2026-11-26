"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth-guard";
import { BUILT_IN_POSTS } from "@/lib/blog";
import { blogPostInputSchema, type BlogPostInput } from "@/lib/blog-schema";
import { loadContentState, markContentManaged } from "@/lib/cms";
import { db } from "@/lib/db";
import { blogPosts } from "@/lib/db/schema";
import { deleteMediaIfUnused } from "@/lib/media";
import { refreshPublicSite } from "@/lib/settings/refresh";

/* Admin → Blog. Everyone who can manage website content can write, publish and delete articles. */

export type BlogResult =
  | { ok: true; id?: string; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function run(fn: (actor: StaffUser) => Promise<BlogResult>): Promise<BlogResult> {
  try {
    const actor = await assertPermission("content.manage");
    const r = await fn(actor);
    if (r.ok) {
      refreshPublicSite("blog");
      revalidatePath("/admin/blog", "layout");
    }
    return r;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[blog]", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * The first time staff change anything, copy the built-in articles into the database so they can be edited
 * and nothing disappears from the website. Safe to call again: existing addresses are skipped.
 */
async function ensureManaged(actor: StaffUser): Promise<number> {
  if ((await loadContentState()).blog) return 0;
  const inserted = await db
    .insert(blogPosts)
    .values(
      BUILT_IN_POSTS.map((p) => ({
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        category: p.category,
        author: p.author,
        publishedOn: p.date,
        status: "published" as const,
        cover: { kind: "library" as const, key: p.cover },
        coverPosition: p.coverPosition ?? "center",
        body: p.body,
        createdBy: actor.id,
        updatedBy: actor.id,
      })),
    )
    .onConflictDoNothing({ target: blogPosts.slug })
    .returning({ id: blogPosts.id });
  await markContentManaged("blog");
  await logActivity({ actorId: actor.id, action: "blog.import", summary: `Copied ${inserted.length} built-in articles into Admin → Blog`, entityType: "blog_post" });
  return inserted.length;
}

export async function startManagingBlog(): Promise<BlogResult> {
  return run(async (actor) => {
    const n = await ensureManaged(actor);
    return { ok: true, message: n ? `${n} articles copied. You can now edit, unpublish or delete them.` : "The blog is already managed here." };
  });
}

export async function saveBlogPost(id: string | null, input: BlogPostInput): Promise<BlogResult> {
  return run(async (actor) => {
    const parsed = blogPostInputSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of parsed.error.issues) fieldErrors[i.path.join(".")] ??= i.message;
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
    }
    const d = parsed.data;
    await ensureManaged(actor);

    const postId = id ? z.uuid().parse(id) : null;
    const [clash] = await db
      .select({ id: blogPosts.id })
      .from(blogPosts)
      .where(postId ? and(eq(blogPosts.slug, d.slug), ne(blogPosts.id, postId)) : eq(blogPosts.slug, d.slug))
      .limit(1);
    if (clash) return { ok: false, error: "Another article already uses this web address.", fieldErrors: { slug: "Already used by another article: change it slightly" } };

    const values = {
      slug: d.slug,
      title: d.title,
      excerpt: d.excerpt,
      category: d.category,
      author: d.author,
      publishedOn: d.publishedOn,
      status: d.status,
      cover: d.cover,
      coverPosition: d.coverPosition,
      body: d.body,
      updatedBy: actor.id,
    };

    if (postId) {
      const [before] = await db.select({ cover: blogPosts.cover, status: blogPosts.status }).from(blogPosts).where(eq(blogPosts.id, postId)).limit(1);
      if (!before) return { ok: false, error: "This article no longer exists. It may have been deleted." };
      await db.update(blogPosts).set(values).where(eq(blogPosts.id, postId));
      // An uploaded cover that was replaced is deleted, unless something else uses it
      const oldImage = before.cover.kind === "upload" ? before.cover.image.id : null;
      const newImage = d.cover.kind === "upload" ? d.cover.image.id : null;
      if (oldImage && oldImage !== newImage) await deleteMediaIfUnused(oldImage);
      const change = before.status !== d.status ? (d.status === "published" ? "Published" : "Unpublished") : "Updated";
      await logActivity({ actorId: actor.id, action: "blog.save", summary: `${change} article “${d.title.slice(0, 80)}”`, entityType: "blog_post", entityId: postId });
      return { ok: true, id: postId, message: d.status === "published" ? "Saved. The article is live." : "Saved as a draft. It isn't on the website." };
    }

    const [row] = await db.insert(blogPosts).values({ ...values, createdBy: actor.id }).returning({ id: blogPosts.id });
    await logActivity({
      actorId: actor.id,
      action: "blog.save",
      summary: `${d.status === "published" ? "Published" : "Drafted"} new article “${d.title.slice(0, 80)}”`,
      entityType: "blog_post",
      entityId: row.id,
    });
    return { ok: true, id: row.id, message: d.status === "published" ? "Published." : "Saved as a draft." };
  });
}

/** Quick publish / unpublish from the list */
export async function setBlogPostStatus(id: string, status: "draft" | "published"): Promise<BlogResult> {
  return run(async (actor) => {
    const postId = z.uuid().parse(id);
    const [row] = await db.update(blogPosts).set({ status, updatedBy: actor.id }).where(eq(blogPosts.id, postId)).returning({ title: blogPosts.title });
    if (!row) return { ok: false, error: "This article no longer exists." };
    await logActivity({ actorId: actor.id, action: "blog.save", summary: `${status === "published" ? "Published" : "Unpublished"} article “${row.title.slice(0, 80)}”`, entityType: "blog_post", entityId: postId });
    return { ok: true, message: status === "published" ? "Published." : "Unpublished: it's no longer on the website." };
  });
}

export async function deleteBlogPost(id: string): Promise<BlogResult> {
  return run(async (actor) => {
    const postId = z.uuid().parse(id);
    const [row] = await db.delete(blogPosts).where(eq(blogPosts.id, postId)).returning({ title: blogPosts.title, cover: blogPosts.cover });
    if (!row) return { ok: false, error: "This article was already deleted." };
    if (row.cover.kind === "upload") await deleteMediaIfUnused(row.cover.image.id);
    await logActivity({ actorId: actor.id, action: "blog.delete", summary: `Deleted article “${row.title.slice(0, 80)}”`, entityType: "blog_post", entityId: postId });
    return { ok: true, message: "Deleted." };
  });
}
