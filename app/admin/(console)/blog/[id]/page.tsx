import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { BlogEditor } from "@/components/admin/blog-editor";
import { Notice, PageHeader } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import type { BlogPostInput } from "@/lib/blog-schema";
import { db } from "@/lib/db";
import { blogPosts } from "@/lib/db/schema";
import { todayInColombo } from "@/lib/ielts";

export const metadata: Metadata = { title: "Edit article" };

export default async function EditArticlePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requirePermission("content.manage");
  const { id } = await params;
  const { saved } = await searchParams;
  const postId = z.uuid().safeParse(id);
  if (!postId.success) notFound();
  const [row] = await db.select().from(blogPosts).where(eq(blogPosts.id, postId.data)).limit(1);
  if (!row) notFound();

  const initial: BlogPostInput = {
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    category: row.category as BlogPostInput["category"],
    author: row.author,
    publishedOn: row.publishedOn,
    status: row.status,
    cover: row.cover,
    coverPosition: row.coverPosition,
    body: row.body,
  };
  const live = row.status === "published" && row.publishedOn <= todayInColombo();

  return (
    <>
      <PageHeader
        title="Edit article"
        description={
          row.status === "draft" ? (
            "Draft: not on the website."
          ) : live ? (
            <>
              Live at{" "}
              <a href={`/blog/${row.slug}`} target="_blank" rel="noopener noreferrer">
                /blog/{row.slug}
              </a>
              . Changes go live when you press Update.
            </>
          ) : (
            `Scheduled: appears on the website on ${row.publishedOn}.`
          )
        }
        actions={<Link href="/admin/blog">All articles</Link>}
      />
      {saved && <Notice tone="success" className="mt-4">Saved.</Notice>}
      {/* key: a fresh editor after saving a new article and landing here */}
      <BlogEditor key={row.id} id={row.id} initial={initial} wasPublished={row.status === "published"} />
    </>
  );
}
