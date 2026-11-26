"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { deleteBlogPost, setBlogPostStatus, startManagingBlog, type BlogResult } from "@/app/admin/(console)/blog/actions";
import { formatDateTime, Notice, Panel } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { categoryLabel, formatDate } from "@/lib/blog-schema";

export type BlogListItem = {
  /** null for the built-in articles, before staff start managing the blog */
  id: string | null;
  slug: string;
  title: string;
  category: string;
  status: "draft" | "published";
  publishedOn: string;
  updatedAt: string | null;
  /** Published, but dated in the future */
  scheduled: boolean;
};

export function BlogList({ items, managed }: { items: BlogListItem[]; managed: boolean }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<BlogResult | null>(null);
  const act = (fn: () => Promise<BlogResult>) => start(async () => setResult(await fn()));

  const live = items.filter((i) => i.status === "published" && !i.scheduled).length;
  const drafts = items.filter((i) => i.status === "draft").length;

  return (
    <div className="mt-6 flex flex-col gap-4">
      {result && (result.ok ? result.message && <Notice tone="success">{result.message}</Notice> : <Notice tone="error">{result.error}</Notice>)}

      {!managed && (
        <Notice tone="info">
          <p>
            These {items.length} articles came with the website. To edit, unpublish or delete them, copy them into the console first.
            Writing a new article does this automatically.
          </p>
          <button
            type="button"
            disabled={pending}
            onClick={() => act(startManagingBlog)}
            className="mt-2 text-sm font-semibold text-primary underline disabled:opacity-60"
          >
            {pending ? "Copying…" : "Start managing these articles"}
          </button>
        </Notice>
      )}

      <Panel>
        <p className="mb-3 text-sm text-muted">
          {live} live · {drafts} {drafts === 1 ? "draft" : "drafts"}
          {items.some((i) => i.scheduled) && ` · ${items.filter((i) => i.scheduled).length} scheduled`}
        </p>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            No articles yet. <Link href="/admin/blog/new">Write the first one</Link>.
          </p>
        ) : (
          <div className="-mx-5 overflow-x-auto md:-mx-6">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-[#E6E2D8] text-xs tracking-[.04em] text-muted uppercase">
                <tr>
                  <th className="px-5 py-2.5 font-semibold md:px-6">Article</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-3 py-2.5 font-semibold">Date</th>
                  <th className="px-5 py-2.5 text-right font-semibold md:px-6">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.slug} className="border-b border-[#EFECE4] last:border-0">
                    <td className="px-5 py-3 md:px-6">
                      {p.id ? (
                        <Link href={`/admin/blog/${p.id}`} className="font-semibold text-heading no-underline hover:text-primary">
                          {p.title}
                        </Link>
                      ) : (
                        <span className="font-semibold text-heading">{p.title}</span>
                      )}
                      <span className="block text-xs text-muted">
                        {categoryLabel(p.category)} · /blog/{p.slug}
                        {p.updatedAt && ` · edited ${formatDateTime(p.updatedAt)}`}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {p.status === "draft" ? (
                        <Badge variant="neutral">Draft</Badge>
                      ) : p.scheduled ? (
                        <Badge variant="info">Scheduled</Badge>
                      ) : (
                        <Badge variant="mint">Live</Badge>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted">{formatDate(p.publishedOn)}</td>
                    <td className="px-5 py-3 md:px-6">
                      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                        {p.status === "published" && !p.scheduled && (
                          <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold">
                            View
                          </a>
                        )}
                        {p.id && (
                          <>
                            <Link href={`/admin/blog/${p.id}`} className="text-sm font-semibold">
                              Edit
                            </Link>
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => act(() => setBlogPostStatus(p.id!, p.status === "published" ? "draft" : "published"))}
                              className="text-sm font-semibold text-primary underline disabled:opacity-60"
                            >
                              {p.status === "published" ? "Unpublish" : "Publish"}
                            </button>
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() =>
                                window.confirm(`Delete “${p.title}”? It disappears from the website and can't be brought back.`) &&
                                act(() => deleteBlogPost(p.id!))
                              }
                              className="text-sm font-semibold text-error underline disabled:opacity-60"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <p className="text-xs text-muted">
        Tip: to take an article down for a while, Unpublish it instead of deleting it. Its web address stops working until you publish it again.
      </p>
      {!managed && (
        <Link href="/blog" target="_blank" className={buttonVariants({ variant: "outline", size: "sm" }) + " self-start"}>
          See the blog on the website
        </Link>
      )}
    </div>
  );
}
