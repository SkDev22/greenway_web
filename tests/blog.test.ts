import { describe, expect, it } from "vitest";
import { BUILT_IN_POSTS } from "@/lib/blog";
import { COVER_LIBRARY, libraryCover } from "@/lib/blog-covers";
import { blogPostInputSchema, readMinutes, slugify, type BlogPostInput } from "@/lib/blog-schema";

const asInput = (p: (typeof BUILT_IN_POSTS)[number]): BlogPostInput => ({
  title: p.title,
  slug: p.slug,
  excerpt: p.excerpt,
  category: p.category,
  author: p.author,
  publishedOn: p.date,
  status: "published",
  cover: { kind: "library", key: p.cover },
  coverPosition: p.coverPosition ?? "center",
  body: p.body,
});

describe("blog", () => {
  it("every built-in article is valid, so it can be edited and saved in the console", () => {
    for (const p of BUILT_IN_POSTS) {
      const r = blogPostInputSchema.safeParse(asInput(p));
      expect(r.success, `${p.slug}: ${r.success ? "" : r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`).toBe(true);
    }
  });

  it("every built-in cover and every library photo exists", () => {
    for (const p of BUILT_IN_POSTS) expect(libraryCover(p.cover), p.cover).toBeDefined();
    expect(new Set(COVER_LIBRARY.map((c) => c.key)).size).toBe(COVER_LIBRARY.length);
  });

  it("makes web addresses from titles", () => {
    expect(slugify("IELTS band scores: what 6.5 really means!")).toBe("ielts-band-scores-what-6-5-really-means");
    expect(slugify("  Study in Japan — 2027 guide ")).toBe("study-in-japan-2027-guide");
  });

  it("rejects bad input with a message for the right field", () => {
    const base = asInput(BUILT_IN_POSTS[0]);
    const bad = blogPostInputSchema.safeParse({ ...base, slug: "Has Spaces", body: [{ type: "h2", text: "Only a heading" }] });
    expect(bad.success).toBe(false);
    const paths = bad.success ? [] : bad.error.issues.map((i) => i.path.join("."));
    expect(paths).toContain("slug");
    // a published article needs a paragraph; a draft doesn't
    expect(paths).toContain("body");
    expect(blogPostInputSchema.safeParse({ ...base, status: "draft", body: [{ type: "h2", text: "Only a heading" }] }).success).toBe(true);
  });

  it("drops empty list lines and needs at least one point", () => {
    const base = asInput(BUILT_IN_POSTS[0]);
    const r = blogPostInputSchema.safeParse({ ...base, body: [{ type: "p", text: "Hi" }, { type: "ul", items: ["One", "", "  ", "Two"] }] });
    expect(r.success && r.data.body[1]).toEqual({ type: "ul", items: ["One", "Two"] });
    expect(blogPostInputSchema.safeParse({ ...base, body: [{ type: "p", text: "Hi" }, { type: "ul", items: ["", ""] }] }).success).toBe(false);
  });

  it("estimates reading time", () => {
    expect(readMinutes([{ type: "p", text: "word ".repeat(450) }])).toBe(3);
    expect(readMinutes([])).toBe(1);
  });
});
