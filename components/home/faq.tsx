"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { EASE_OUT, Reveal } from "@/components/motion/motion";
import type { PublicFaq } from "@/lib/cms/schema";
import { cn } from "@/lib/utils";

/** Home page FAQ, from Admin → Website content → FAQs (built-in questions until staff add their own). */
export function Faq({ items: faqs }: { items: PublicFaq[] }) {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" aria-labelledby="faq-h" className="mx-auto max-w-[920px] px-4 pb-10 md:px-6 md:pb-[88px]">
      <Reveal y={16}>
        <h2 id="faq-h" className="mb-4 font-display text-[30px] leading-[1.1] font-bold text-heading md:mb-6 md:text-center md:text-[40px]">
          <span className="md:hidden">FAQ</span>
          <span className="hidden md:inline">Frequently asked questions</span>
        </h2>
      </Reveal>
      <Reveal delay={0.1} className="flex flex-col gap-2 md:gap-2.5">
        {faqs.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.id} className="rounded-[14px] border border-border bg-surface md:rounded-lg">
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-${i}`}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left text-[15px] font-semibold text-heading md:min-h-16 md:px-5 md:py-4 md:text-[17px]"
                >
                  {f.question}
                  <motion.span
                    aria-hidden="true"
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                    className={cn(
                      "inline-flex shrink-0 items-center justify-center text-xl text-primary md:size-8 md:rounded-full md:bg-mint",
                    )}
                  >
                    +
                  </motion.span>
                </button>
              </h3>
              {/* Always rendered so aria-controls resolves; height animates open/closed */}
              <motion.div
                id={`faq-${i}`}
                initial={false}
                animate={isOpen ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                inert={!isOpen}
                aria-hidden={!isOpen}
                className="overflow-hidden"
              >
                <p className="px-4 pb-4 text-sm leading-relaxed text-muted md:px-5 md:pb-5 md:text-[15px]">{f.answer}</p>
              </motion.div>
            </div>
          );
        })}
      </Reveal>
    </section>
  );
}
