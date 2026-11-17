import Link from "next/link";
import { BodyBlock, tocFrom } from "@/components/content/body-block";
import { Reveal } from "@/components/motion/motion";
import { getContact } from "@/lib/settings";
import type { Block } from "@/lib/content";

/** Long-form page (privacy, terms) with breadcrumb, table of contents and article typography. */
export async function LegalPage({
  title,
  lead,
  updated,
  breadcrumb,
  blocks,
}: {
  title: string;
  lead: string;
  /** Human-readable "last updated" date */
  updated: string;
  breadcrumb: string;
  blocks: Block[];
}) {
  const contact = await getContact();
  const toc = tocFrom(blocks);
  return (
    <div className="container-page pt-6 pb-14 md:pb-[88px]">
      <nav aria-label="Breadcrumb" className="mb-8 text-sm">
        <ol className="flex gap-2 text-muted">
          <li><Link href="/">Home</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{breadcrumb}</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-14">
        <article className="min-w-0 max-w-180">
          <Reveal as="header" immediate y={20}>
            <h1 className="font-display text-[clamp(34px,4vw,52px)] leading-[1.06] font-bold tracking-[-.015em] text-heading">{title}</h1>
            <p className="mt-4 text-lg leading-relaxed text-muted">{lead}</p>
            <p className="mt-3 text-sm text-muted">Last updated: {updated}</p>
          </Reveal>

          {/* Remove this notice once the text has been reviewed */}
          <p role="note" className="mt-6 rounded-lg border border-dashed border-border-strong bg-cream px-4 py-3 text-sm text-cream-foreground">
            <strong>Draft for review.</strong> This page is a starting template. Have it checked by a legal adviser before the site goes live.
          </p>

          <div className="mt-10">
            {blocks.map((b, i) => (
              <BodyBlock key={i} block={b} />
            ))}
          </div>
        </article>

        <aside aria-label="On this page" className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
          <nav aria-labelledby="legal-toc-h" className="rounded-xl border border-border bg-surface p-5">
            <h2 id="legal-toc-h" className="mb-3 text-xs font-semibold tracking-[.08em] text-muted uppercase">On this page</h2>
            <ol className="flex flex-col gap-1 border-l-2 border-border">
              {toc.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="-ml-0.5 block border-l-2 border-transparent py-1.5 pl-3.5 text-sm text-muted no-underline hover:border-primary hover:text-heading">
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="mt-5 rounded-xl border border-border bg-surface p-5 text-sm text-muted">
            <strong className="mb-1 block font-display text-base text-heading">Questions?</strong>
            Email <a href={`mailto:${contact.email}`}>{contact.email}</a> or call{" "}
            <a href={contact.phoneHref}>{contact.phoneDisplay}</a>.
          </div>
        </aside>
      </div>
    </div>
  );
}
