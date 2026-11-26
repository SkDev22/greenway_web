import "server-only";
import { unstable_cache } from "next/cache";
import { and, desc, eq, lte } from "drizzle-orm";
import { BUILT_IN_POSTS, type BuiltInPost } from "@/lib/blog";
import { libraryCover } from "@/lib/blog-covers";
import type { CategorySlug, CoverInput } from "@/lib/blog-schema";
import { loadContentState } from "@/lib/cms";
import { mediaUrl } from "@/lib/cms/schema";
import type { Block } from "@/lib/content";
import { db } from "@/lib/db";
import { blogPosts } from "@/lib/db/schema";
import { todayInColombo } from "@/lib/ielts";
import { CACHE_TAGS } from "@/lib/settings";

/*
 * Blog articles for the public site. Until staff start managing the blog (content_state.blog), these are the
 * built-in articles in lib/blog.ts; after that, the published articles in the database whose date has come.
 * Cached under the "blog" tag; Admin → Blog refreshes it on every save.
 */

export type PostCover = { src: string; width: number; height: number; blurDataURL?: string };

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  category: CategorySlug;
  /** YYYY-MM-DD */
  date: string;
  author: string;
  cover: PostCover;
  coverPosition: string;
  body: Block[];
};

const FALLBACK_COVER = libraryCover("office")!;

export function resolveCover(cover: CoverInput): PostCover {
  if (cover.kind === "upload") return { src: mediaUrl(cover.image.id), width: cover.image.width, height: cover.image.height };
  const photo = libraryCover(cover.key) ?? FALLBACK_COVER;
  return { src: photo.image.src, width: photo.image.width, height: photo.image.height, blurDataURL: photo.image.blurDataURL };
}

function fromBuiltIn(p: BuiltInPost): Post {
  return { ...p, cover: resolveCover({ kind: "library", key: p.cover }), coverPosition: p.coverPosition ?? "center" };
}

const readPublished = unstable_cache(
  async (): Promise<Post[]> => {
    if (!(await loadContentState()).blog) return BUILT_IN_POSTS.map(fromBuiltIn);
    const rows = await db
      .select()
      .from(blogPosts)
      .where(and(eq(blogPosts.status, "published"), lte(blogPosts.publishedOn, todayInColombo())))
      .orderBy(desc(blogPosts.publishedOn), desc(blogPosts.createdAt));
    return rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      excerpt: r.excerpt,
      category: r.category as CategorySlug,
      date: r.publishedOn,
      author: r.author,
      cover: resolveCover(r.cover),
      coverPosition: r.coverPosition,
      body: r.body,
    }));
  },
  ["blog-posts-v1"],
  // An hour, so an article dated for a future day appears within the hour after midnight
  { tags: [CACHE_TAGS.blog], revalidate: 60 * 60 },
);

/** Published articles, newest first (optionally one category) */
export async function getPosts(category?: string): Promise<Post[]> {
  let posts: Post[];
  try {
    posts = await readPublished();
  } catch (e) {
    console.error("[blog] articles unavailable, showing the built-in ones", e);
    posts = BUILT_IN_POSTS.map(fromBuiltIn);
  }
  return category ? posts.filter((p) => p.category === category) : posts;
}

export async function getPost(slug: string): Promise<Post | undefined> {
  return (await getPosts()).find((p) => p.slug === slug);
}

/** Same category first, then the newest of the rest */
export async function getRelatedPosts(post: Post, count = 3): Promise<Post[]> {
  const others = (await getPosts()).filter((p) => p.slug !== post.slug);
  return [...others.filter((p) => p.category === post.category), ...others.filter((p) => p.category !== post.category)].slice(0, count);
}
