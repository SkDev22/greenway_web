import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PostCard } from "@/components/blog/post-card";
import { ConsultCta } from "@/components/blog/consult-cta";
import { Badge } from "@/components/ui/badge";
import { ArrowRightIcon } from "@/components/icons";
import { categories, categoryLabel, formatDate, readMinutes, type CategorySlug } from "@/lib/blog-schema";
import { getPosts } from "@/lib/blog-store";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/motion";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blog — visa updates & study guides",
  description: "Practical guides on student visas, IELTS, scholarships and travel from the Greenway Visa Center team in Kurunegala.",
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const active = categories.some((c) => c.slug === category) ? (category as CategorySlug) : undefined;
  const posts = await getPosts(active);
  // Feature the newest article only on the unfiltered view
  const [featured, ...rest] = active ? [undefined, ...posts] : posts;

  return (
    <>
      <section aria-labelledby="blog-h" className="border-b border-border bg-background-alt">
        <div className="container-page pt-6 pb-10 md:pb-14">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm">
            <ol className="flex gap-2 text-muted">
              <li><Link href="/">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Blog</li>
            </ol>
          </nav>
          <p className="mb-2 text-[13px] font-semibold tracking-[.08em] text-primary uppercase">Greenway blog</p>
          <h1 id="blog-h" className="font-display text-[clamp(36px,4.5vw,56px)] leading-[1.05] font-bold tracking-[-.02em] text-heading">
            Visa updates &amp; study guides
          </h1>
          <p className="mt-3 max-w-160 text-lg text-muted">
            Practical advice on studying abroad, IELTS, scholarships and visas from our consultants in Kurunegala.
          </p>

          <nav aria-label="Filter by category" className="mt-8 flex flex-wrap gap-2">
            {[{ slug: undefined, label: "All" }, ...categories].map((c) => {
              const isActive = active === c.slug;
              return (
                <Link
                  key={c.label}
                  href={c.slug ? `/blog?category=${c.slug}` : "/blog"}
                  aria-current={isActive ? "page" : undefined}
                  scroll={false}
                  className={cn(
                    "inline-flex h-11 items-center rounded-full border border-border-strong bg-surface px-4.5 text-[15px] text-foreground no-underline hover:border-primary hover:text-heading",
                    isActive && "border-deep bg-deep font-semibold text-white hover:border-deep hover:text-white",
                  )}
                >
                  {c.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="container-page flex flex-col gap-10 py-10 md:gap-14 md:py-14">
        {featured && (
          <Reveal immediate delay={0.1} y={32}>
          <article className="group relative grid overflow-hidden rounded-3xl border border-border bg-surface md:grid-cols-2">
            <div className="relative aspect-[16/10] overflow-hidden bg-deep md:aspect-auto md:min-h-90">
              <Image
                src={featured.cover.src}
                alt=""
                fill
                preload
                sizes="(min-width: 768px) 640px, 100vw"
                placeholder={featured.cover.blurDataURL ? "blur" : "empty"}
                blurDataURL={featured.cover.blurDataURL}
                className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                style={{ objectPosition: featured.coverPosition }}
              />
            </div>
            <div className="flex flex-col justify-center gap-4 p-6 md:p-10">
              <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-muted">
                <Badge variant="featured">Latest</Badge>
                <Badge variant="mint">{categoryLabel(featured.category)}</Badge>
                <time dateTime={featured.date}>{formatDate(featured.date)}</time>
                <span aria-hidden="true">·</span>
                <span>{readMinutes(featured.body)} min read</span>
              </div>
              <h2 className="font-display text-[26px] leading-[1.15] font-bold md:text-[34px]">
                <Link href={`/blog/${featured.slug}`} className="text-heading no-underline after:absolute after:inset-0 hover:text-primary">
                  {featured.title}
                </Link>
              </h2>
              <p className="text-base leading-relaxed text-muted md:text-[17px]">{featured.excerpt}</p>
              <span className="inline-flex items-center gap-2 font-semibold text-primary">
                Read article <ArrowRightIcon size={18} />
              </span>
            </div>
          </article>
          </Reveal>
        )}

        <section aria-labelledby="all-posts-h">
          <h2 id="all-posts-h" className="mb-6 font-display text-[26px] font-bold text-heading md:text-[32px]">
            {active ? `${categoryLabel(active)} articles` : "More articles"}
          </h2>
          {rest.length > 0 ? (
            // keyed by category so the cards animate in again when the filter changes
            <Stagger key={active ?? "all"} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {rest.map(
                (p) =>
                  p && (
                    <StaggerItem key={p.slug}>
                      <PostCard post={p} />
                    </StaggerItem>
                  ),
              )}
            </Stagger>
          ) : (
            <div className="rounded-xl border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
              <p className="font-semibold text-heading">No articles in this category yet.</p>
              <Link href="/blog" className="mt-2 inline-flex min-h-11 items-center font-semibold">See all articles →</Link>
            </div>
          )}
        </section>

        <ConsultCta />
      </div>
    </>
  );
}
