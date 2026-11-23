import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/content/page-hero";
import { FaqList } from "@/components/content/faq-list";
import { ServiceCard } from "@/components/content/service-card";
import { ConsultCta } from "@/components/blog/consult-cta";
import { FlagChip } from "@/components/site/header";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/motion";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRightIcon, CheckIcon, ClipboardCheckIcon, PhoneIcon } from "@/components/icons";
import { headingId } from "@/lib/content";
import { getService, serviceGroupLabels, services } from "@/lib/services";
import { destinations, steps, travelSteps } from "@/lib/site";
import { getContact, getIeltsOverview } from "@/lib/settings";
import { ieltsNextBatchSentence } from "@/lib/ielts";
import { cardGridCols, cn } from "@/lib/utils";

/** Preselects the eligibility check's first answer (its "link name") */
const ELIGIBILITY_GOAL: Record<string, string> = { "tourist-visa": "travel", "visitor-visa": "visit" };

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) return {};
  return {
    title: s.title,
    description: s.lead,
    alternates: { canonical: `/services/${s.slug}` },
    openGraph: { title: `${s.title} — Greenway Visa Center`, description: s.lead, images: [{ url: s.image.src, width: s.image.width, height: s.image.height }] },
  };
}

export default async function ServicePage({ params }: Props) {
  const contact = await getContact();
  const { slug } = await params;
  const s = getService(slug);
  if (!s) notFound();

  // Live IELTS batch answer (Admin → IELTS) replaces the {{ielts-next-batch}} token
  const faqs = s.faqs.some((f) => f.a.includes("{{ielts-next-batch}}"))
    ? await getIeltsOverview().then((o) => s.faqs.map((f) => ({ ...f, a: f.a.replace("{{ielts-next-batch}}", ieltsNextBatchSentence(o)) })))
    : s.faqs;

  const enquiryHref = `/contact?service=${encodeURIComponent(s.enquiry)}`;
  const dests = destinations.filter((d) => s.destinations.includes(d.slug));
  const related = services.filter((o) => o.slug !== s.slug && (o.group === s.group || o.slug === "support-services")).slice(0, 3);

  // Placed next to "How it works" when there's no "What to prepare" list, otherwise below it
  const faqBlock = (
    <>
      <FaqList id="service-faq-h" items={faqs} />
      <p className="mt-6 text-sm text-muted">
        General guidance only. Requirements change and differ by country and course. A consultant will confirm what applies to you.
      </p>
    </>
  );

  return (
    <>
      <PageHero
        id="service-h"
        image={s.image}
        imagePosition={s.imagePosition}
        crumbs={[{ label: "Services", href: "/services" }, { label: s.title }]}
        eyebrow={<><span className="size-2 rounded-full bg-gold-light" />{serviceGroupLabels[s.group]}</>}
        title={s.title}
        lead={s.lead}
      >
        <Link href={enquiryHref} className={cn(buttonVariants({ variant: "gold", size: "lg" }), "md:px-7")}>
          {s.slug === "ielts-preparation" ? "Register for IELTS" : "Book Free Consultation"}
        </Link>
        <Link href={`/eligibility?goal=${ELIGIBILITY_GOAL[s.slug] ?? "study"}`} className={buttonVariants({ variant: "ghostLight", size: "lg" })}>
          Check Your Eligibility
        </Link>
      </PageHero>

      <div className="container-page flex flex-col gap-14 py-14 md:gap-[72px] md:py-[88px]">
        {/* Who it's for + quick contact */}
        <section aria-labelledby="for-h" className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
          <Reveal className="rounded-3xl border border-border bg-surface p-6 md:p-8">
            <h2 id="for-h" className="mb-5 font-display text-[26px] font-bold text-heading md:text-[30px]">Who this is for</h2>
            <ul className="flex flex-col gap-3.5">
              {s.forWho.map((w) => (
                <li key={w} className="flex items-start gap-3 text-[16px] text-muted-strong md:text-[17px]">
                  <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-cream text-gold-text">
                    <CheckIcon size={15} strokeWidth={2.6} />
                  </span>
                  {w}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1} x={24} y={0} className="flex flex-col gap-3 rounded-3xl bg-deep p-6 text-white md:p-8">
            <span className="inline-flex size-11 items-center justify-center rounded-md bg-gold-light/16 text-gold-light">
              <ClipboardCheckIcon size={22} />
            </span>
            <h2 className="font-display text-xl font-semibold">Free consultation</h2>
            <p className="text-sm text-on-deep-muted">Talk to a consultant about your plans. In our Kurunegala office or online. Consultations are always free.</p>
            <a href={contact.phoneHref} className="inline-flex min-h-11 items-center gap-2 font-semibold text-gold-light hover:text-white">
              <PhoneIcon size={18} />
              {contact.phoneDisplay}
            </a>
            <Link href={enquiryHref} className={cn(buttonVariants({ variant: "gold", size: "md", block: true }), "mt-1")}>
              Send an enquiry <ArrowRightIcon size={18} />
            </Link>
          </Reveal>
        </section>

        {/* How we help — each card has an anchor (e.g. #points-assessment) used by the menus */}
        <section aria-labelledby="help-h">
          <Reveal y={16}>
            <p className="mb-2 text-[13px] font-semibold tracking-[.08em] text-primary uppercase">How we help</p>
            <h2 id="help-h" className="mb-6 font-display text-[28px] font-bold text-heading md:mb-8 md:text-[36px]">What’s included</h2>
          </Reveal>
          <Stagger className={cn("grid grid-cols-1 gap-4 lg:gap-5", cardGridCols(s.help.length))}>
            {s.help.map((h, i) => (
              <StaggerItem key={h.title} className="h-full">
                <article id={headingId(h.title)} className="flex h-full scroll-mt-28 flex-col gap-2.5 rounded-xl border border-border bg-surface p-6 target:border-primary target:shadow-card">
                  <span className="font-display text-sm font-bold text-gold-text">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="font-display text-xl font-semibold text-heading">{h.title}</h3>
                  <p className="text-[15px] leading-normal text-muted">{h.desc}</p>
                </article>
              </StaggerItem>
            ))}
          </Stagger>
        </section>

        {/* Process + what to prepare */}
        <section aria-labelledby="process-h" className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
          <Reveal className="rounded-3xl border border-border bg-surface p-6 md:p-8">
            <h2 id="process-h" className="mb-6 font-display text-[26px] font-bold text-heading md:text-[30px]">How it works</h2>
            <ol className="flex flex-col gap-5">
              {(s.group === "travel" ? travelSteps : steps).map((st, i) => (
                <li key={st.title} className="flex gap-4">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-deep font-display font-bold text-gold-light">{i + 1}</span>
                  <span>
                    <strong className="block font-display text-lg text-heading">{st.title}</strong>
                    <span className="text-[15px] text-muted">{st.desc}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Reveal>
          {/* Without a "What to prepare" list, the FAQs fill the second column instead of leaving it empty */}
          {!s.prepare && <Reveal delay={0.1}>{faqBlock}</Reveal>}
          {s.prepare && (
            <Reveal delay={0.1} className="flex flex-col rounded-3xl bg-background-alt p-6 md:p-8">
              <h2 className="mb-2 font-display text-[26px] font-bold text-heading md:text-[30px]">What to prepare</h2>
              <p className="mb-5 text-[15px] text-muted">Bring what you have to your consultation — we’ll tell you exactly what’s needed for your case.</p>
              <ul className="flex flex-col gap-3">
                {s.prepare.map((p) => (
                  <li key={p} className="flex items-start gap-3 rounded-lg bg-surface px-4 py-3 text-[15px] text-muted-strong">
                    <CheckIcon size={18} strokeWidth={2.4} className="mt-0.5 text-primary" />
                    {p}
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
        </section>

        {/* Destinations */}
        {dests.length > 0 && (
          <section aria-labelledby="dests-h">
            <Reveal y={16}>
              <h2 id="dests-h" className="mb-5 font-display text-[26px] font-bold text-heading md:text-[30px]">Available destinations</h2>
            </Reveal>
            <Stagger as="ul" stagger={0.05} className="flex flex-wrap gap-3">
              {dests.map((d) => (
                <StaggerItem as="li" key={d.slug}>
                  <Link
                    href={`/destinations/${d.slug}`}
                    className="inline-flex min-h-12 items-center gap-3 rounded-full border border-border bg-surface py-2 pr-4 pl-2 font-semibold text-heading no-underline transition-colors hover:border-primary hover:text-heading"
                  >
                    <FlagChip code={d.code} />
                    {d.name}
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        )}

        {/* Left-aligned with the other sections (was centred and indented) */}
        {s.prepare && <div className="w-full max-w-230">{faqBlock}</div>}

        {related.length > 0 && (
          <section aria-labelledby="related-h">
            <Reveal y={16}>
              <h2 id="related-h" className="mb-6 font-display text-[26px] font-bold text-heading md:text-[32px]">Related services</h2>
            </Reveal>
            <Stagger className={cn("grid grid-cols-1 gap-4 lg:gap-5", cardGridCols(related.length))}>
              {related.map((r) => (
                <StaggerItem key={r.slug}>
                  <ServiceCard service={r} />
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        )}

        <ConsultCta />
      </div>
    </>
  );
}
