import { Reveal } from "@/components/motion/motion";

/** Simple, no-JS FAQ using native <details>, styled like the home-page FAQ. */
export function FaqList({ id, title = "Frequently asked questions", items }: { id: string; title?: string; items: { q: string; a: string }[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby={id}>
      <Reveal y={16}>
        <h2 id={id} className="mb-5 font-display text-[28px] leading-tight font-bold text-heading md:text-[32px]">{title}</h2>
      </Reveal>
      <div className="flex flex-col gap-2.5">
        {items.map((f) => (
          <details key={f.q} className="group rounded-lg border border-border bg-surface open:border-primary/40">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[16px] font-semibold text-heading md:text-[17px] [&::-webkit-details-marker]:hidden">
              {f.q}
              <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-mint text-xl text-primary transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="px-5 pb-5 text-[15px] leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
