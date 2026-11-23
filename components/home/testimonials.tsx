"use client";

import { useRef, useState } from "react";
import { SectionHeading } from "@/components/home/section-heading";
import { Reveal } from "@/components/motion/motion";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import Image from "next/image";
import { mediaUrl, type PublicTestimonial } from "@/lib/cms/schema";
import { cn } from "@/lib/utils";

/** Client stories from Admin → Website content → Testimonials (published, with written permission). */
export function Testimonials({ items: testimonials }: { items: PublicTestimonial[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const step = () => {
    const el = track.current;
    if (!el) return 1;
    const items = el.children;
    return items.length > 1 ? (items[1] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft : el.clientWidth;
  };
  const go = (i: number) => track.current?.scrollTo({ left: i * step(), behavior: "smooth" });
  // Fewer stories than fill a desktop row: centre the heading and cards instead of leaving them on the left
  const few = testimonials.length < 3;

  return (
    <section aria-labelledby="t-h" className="container-page pb-10 md:pb-[88px]">
      <div className={cn("mb-4 flex flex-wrap items-end justify-between gap-4 md:mb-7", few && "md:justify-center md:text-center")}>
        <SectionHeading id="t-h" eyebrow="Success stories" title="Journeys we've helped begin" mobileTitle="Success stories" />
        {/* Desktop shows 3 at once — arrows only appear when there are more reviews to scroll to */}
        <div className={cn("hidden gap-2", testimonials.length > 3 && "md:flex")}>
          <button
            type="button"
            aria-label="Previous story"
            onClick={() => go(Math.max(0, index - 1))}
            className="inline-flex size-12 items-center justify-center rounded-full border border-border-strong bg-surface text-heading"
          >
            <ChevronLeftIcon size={18} />
          </button>
          <button
            type="button"
            aria-label="Next story"
            onClick={() => go(Math.min(testimonials.length - 1, index + 1))}
            className="inline-flex size-12 items-center justify-center rounded-full bg-deep text-white"
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      <Reveal delay={0.1}>
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / Math.max(step(), 1)))}
        className={cn(
          "grid snap-x snap-mandatory auto-cols-[100%] grid-flow-col gap-4 overflow-x-auto [scrollbar-width:none] md:auto-cols-[calc((100%-48px)/3)] md:gap-6 [&::-webkit-scrollbar]:hidden",
          few && "md:justify-center",
        )}
      >
        {testimonials.map((t) => (
          <figure
            key={t.id}
            className="m-0 flex snap-start flex-col gap-3.5 rounded-xl border border-border bg-surface p-5 md:gap-[18px] md:p-6"
          >
            <span aria-hidden="true" className="font-display text-[44px] leading-[0.6] text-gold">“</span>
            <blockquote className="m-0 flex-1 text-[15px] leading-relaxed text-muted md:text-base">{t.quote}</blockquote>
            <figcaption className="flex items-center gap-3 text-sm">
              {t.photo ? (
                <Image src={mediaUrl(t.photo.id)} alt="" width={48} height={48} className="size-11 shrink-0 rounded-full object-cover md:size-12" />
              ) : (
                <span aria-hidden="true" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-mint font-display font-bold text-primary md:size-12">
                  {t.name.trim()[0]?.toUpperCase()}
                </span>
              )}
              <span>
                <strong className="block text-heading">{t.name}</strong>
                {(t.destination || t.visa) && <span className="text-muted">{[t.destination, t.visa].filter(Boolean).join(" · ")}</span>}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
      </Reveal>

      <div className="mt-2 flex justify-center gap-1 md:hidden">
        {testimonials.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Story ${i + 1}`}
            aria-current={index === i || undefined}
            onClick={() => go(i)}
            className="inline-flex size-11 items-center justify-center"
          >
            <span className={cn("h-2 rounded-full transition-[width]", index === i ? "w-6 bg-deep" : "w-2 bg-border-strong")} />
          </button>
        ))}
      </div>
    </section>
  );
}
