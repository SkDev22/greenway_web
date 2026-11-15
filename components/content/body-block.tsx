import { headingId, type Block } from "@/lib/content";

/** Renders one structured content block with the site's article typography. */
export function BodyBlock({ block }: { block: Block }) {
  switch (block.type) {
    case "h2":
      return (
        <h2 id={headingId(block.text)} className="mt-10 mb-4 scroll-mt-28 font-display text-[26px] leading-tight font-bold text-heading first:mt-0">
          {block.text}
        </h2>
      );
    case "p":
      return <p className="mb-5 text-[17px] leading-[1.75] text-foreground/90">{block.text}</p>;
    case "ul":
      return (
        <ul className="mb-6 flex flex-col gap-2.5">
          {block.items.map((it) => (
            <li key={it} className="relative pl-6 text-[17px] leading-relaxed text-foreground/90 before:absolute before:top-[0.7em] before:left-1 before:size-2 before:rounded-full before:bg-gold">
              {it}
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className="mb-6 flex flex-col gap-3">
          {block.items.map((it, i) => (
            <li key={it} className="flex gap-3.5 text-[17px] leading-relaxed text-foreground/90">
              <span aria-hidden="true" className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-deep font-display text-sm font-bold text-gold-light">
                {i + 1}
              </span>
              <span>{it}</span>
            </li>
          ))}
        </ol>
      );
    case "tip":
      return (
        <aside className="my-8 rounded-xl border border-[#EADBB4] bg-cream px-6 py-5">
          <strong className="block font-display text-lg text-heading">{block.title}</strong>
          <p className="mt-1.5 text-[15px] leading-relaxed text-cream-foreground">{block.text}</p>
        </aside>
      );
  }
}

/** Table of contents built from a list of blocks' h2 headings. */
export function tocFrom(blocks: Block[]) {
  return blocks.filter((b): b is Extract<Block, { type: "h2" }> => b.type === "h2").map((h) => ({ id: headingId(h.text), text: h.text }));
}
