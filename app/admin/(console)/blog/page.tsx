import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { BlogList, type BlogListItem } from "@/components/admin/blog-list";
import { PageHeader } from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth-guard";
import { BUILT_IN_POSTS } from "@/lib/blog";
import { loadContentState } from "@/lib/cms";
import { db } from "@/lib/db";
import { blogPosts } from "@/lib/db/schema";
import { todayInColombo } from "@/lib/ielts";

export const metadata: Metadata = { title: "Blog" };

export default async function BlogAdminPage() {
  await requirePermission("content.manage");
  const state = await loadContentState();
  const today = todayInColombo();

  const items: BlogListItem[] = state.blog
    ? (
        await db
          .select({ id: blogPosts.id, slug: blogPosts.slug, title: blogPosts.title, category: blogPosts.category, status: blogPosts.status, publishedOn: blogPosts.publishedOn, updatedAt: blogPosts.updatedAt })
          .from(blogPosts)
          .orderBy(desc(blogPosts.publishedOn), desc(blogPosts.createdAt))
      ).map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString(), scheduled: r.status === "published" && r.publishedOn > today }))
    : BUILT_IN_POSTS.map((p) => ({ id: null, slug: p.slug, title: p.title, category: p.category, status: "published" as const, publishedOn: p.date, updatedAt: null, scheduled: false }));

  return (
    <>
      <PageHeader
        title="Blog"
        description="Articles on the Blog page and the home page. Drafts stay private until you publish them; published articles go live as soon as you save."
        actions={
          <Link href="/admin/blog/new" className={buttonVariants({ variant: "primary", size: "md" })}>
            New article
          </Link>
        }
      />
      <BlogList items={items} managed={state.blog} />
    </>
  );
}
