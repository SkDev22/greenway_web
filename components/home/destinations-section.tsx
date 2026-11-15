"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { EASE_OUT, Stagger, itemVariants } from "@/components/motion/motion";
import { SectionHeading } from "@/components/home/section-heading";
import { FlagChip } from "@/components/site/header";
import { ArrowRightIcon } from "@/components/icons";
import { destinations, type Region } from "@/lib/site";
import { cn } from "@/lib/utils";

const FILTERS: { label: string; value: Region | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Asia-Pacific", value: "apac" },
  { label: "Europe", value: "europe" },
  { label: "North America", value: "na" },
];

export function DestinationsSection() {
  const [region, setRegion] = useState<Region | "all">("all");

  return (
    <section aria-labelledby="dest-h" className="mb-10 bg-background-alt py-9 md:mb-[88px] md:py-[88px]">
      <div className="container-page pr-0 md:pr-6">
        <div className="mb-1.5 flex flex-wrap items-end justify-between gap-6 pr-4 md:mb-7 md:pr-0">
          <SectionHeading id="dest-h" eyebrow="Study destinations" title="Where would you like to study?" mobileTitle="Study destinations" />
          <div role="group" aria-label="Filter destinations" className="hidden flex-wrap gap-2 md:flex">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={region === f.value}
                onClick={() => setRegion(f.value)}
                className={cn(
                  "h-11 rounded-full border border-border-strong px-[18px] text-foreground",
                  region === f.value && "border-deep bg-deep font-semibold text-white",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mb-4 text-sm text-muted md:hidden">Swipe to explore →</p>

        <Stagger stagger={0.06} className="flex snap-x snap-mandatory gap-3 overflow-x-auto pr-4 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:pr-0 lg:gap-5">
          {destinations.map((d) => {
            const shown = region === "all" || d.region === region;
            return (
              // `layout` glides the remaining cards into place when a filter hides others
              <motion.div
                key={d.code}
                layout
                variants={itemVariants}
                transition={{ layout: { duration: 0.45, ease: EASE_OUT } }}
                className={cn("w-60 flex-none snap-start md:w-auto", !shown && "md:hidden")}
              >
              <Link
                href={`/destinations/${d.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-border bg-surface text-foreground no-underline transition-[transform,box-shadow] duration-200 hover:text-foreground motion-safe:hover:-translate-y-1 hover:shadow-card md:rounded-xl"
              >
                {d.image ? (
                  <div className="relative h-[140px] overflow-hidden bg-deep md:aspect-[16/10] md:h-auto">
                    {/* Decorative: the card's text already names the destination */}
                    <Image
                      src={d.image.src}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 300px, (min-width: 768px) 25vw, 240px"
                      placeholder="blur"
                      className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
                      style={{ objectPosition: d.image.position }}
                    />
                  </div>
                ) : (
                  <div role="img" aria-label={`Photo placeholder: ${d.photo}`} className="ph flex h-[140px] items-end p-2.5 text-[11px] md:aspect-[16/10] md:h-auto md:p-3 md:text-xs">
                    Photo · {d.photo}
                  </div>
                )}
                <div className="flex items-center gap-2.5 p-3.5 md:py-3 lg:gap-3 lg:px-4.5 lg:py-4">
                  <FlagChip code={d.code} />
                  <span className="flex min-w-0 flex-col">
                    <strong className="font-display text-[17px] leading-tight text-heading md:text-base lg:text-lg">{d.name}</strong>
                    <span className="hidden text-xs text-muted md:inline lg:text-[13px]">{d.long}</span>
                  </span>
                  <ArrowRightIcon size={18} className="ml-auto hidden shrink-0 text-primary lg:block" />
                </div>
              </Link>
              </motion.div>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
