import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { categoryLabel, formatDate, readMinutes } from "@/lib/blog-schema";
import type { Post } from "@/lib/blog-store";
import { cn } from "@/lib/utils";

/**
 * Article card. `compact` = horizontal thumbnail layout on mobile (used on the home page).
 * The whole card is clickable via the title link's ::after overlay.
 */
export function PostCard({ post, compact = false, headingLevel = "h3" }: { post: Post; compact?: boolean; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  return (
    <article
      className={cn(
        "group relative flex h-full overflow-hidden border border-border bg-surface transition-[transform,box-shadow] duration-200 hover:shadow-card motion-safe:hover:-translate-y-1",
        compact ? "gap-3 rounded-lg p-3 md:flex-col md:gap-0 md:rounded-xl md:p-0" : "flex-col rounded-xl",
      )}
    >
      <div className={cn("relative shrink-0 overflow-hidden bg-deep", compact ? "size-[88px] rounded-md md:aspect-video md:size-auto md:rounded-none" : "aspect-video")}>
        <Image
          src={post.cover.src}
          alt=""
          fill
          sizes={compact ? "(min-width: 768px) 400px, 88px" : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"}
          placeholder={post.cover.blurDataURL ? "blur" : "empty"}
          blurDataURL={post.cover.blurDataURL}
          className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
          style={{ objectPosition: post.coverPosition }}
        />
      </div>
      <div className={cn("flex flex-1 flex-col", compact ? "gap-1.5 md:gap-2.5 md:px-5.5 md:pt-5 md:pb-6" : "gap-3 p-5.5")}>
        <div className="flex items-center gap-2.5 text-xs text-muted md:text-[13px]">
          <Badge variant="mint">{categoryLabel(post.category)}</Badge>
          <span>{readMinutes(post.body)} min read</span>
        </div>
        <Heading className={cn("font-display leading-tight font-semibold", compact ? "text-base md:text-xl" : "text-xl")}>
          <Link href={`/blog/${post.slug}`} className="text-heading no-underline after:absolute after:inset-0 hover:text-primary">
            {post.title}
          </Link>
        </Heading>
        {!compact && <p className="line-clamp-3 text-[15px] leading-normal text-muted">{post.excerpt}</p>}
        {!compact && (
          <time dateTime={post.date} className="mt-auto pt-1 text-[13px] text-muted">
            {formatDate(post.date)}
          </time>
        )}
      </div>
    </article>
  );
}
