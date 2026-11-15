import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/content/page-hero";
import { ServiceCard } from "@/components/content/service-card";
import { ConsultCta } from "@/components/blog/consult-cta";
import { FlagChip } from "@/components/site/header";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/motion";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { getDestination, thingsToCheck } from "@/lib/destinations";
import { services } from "@/lib/services";
import { destinations, steps } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return destinations.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = getDestination(slug);
  if (!d) return {};
  return {
    title: `Study in ${d.name}`,
    description: d.intro,
    alternates: { canonical: `/destinations/${d.slug}` },
    openGraph: d.image ? { images: [{ url: d.image.src.src, width: d.image.src.width, height: d.image.src.height }] } : undefined,
  };
}

export default async function DestinationPage({ params }: Props) {
  const { slug } = await params;
  const d = getDestination(slug);
  if (!d || !d.image) notFound();

  const relatedServices = d.services.map((s) => services.find((x) => x.slug === s)).filter((s) => s !== undefined);
  const checks = d.note ? [...thingsToCheck, d.note] : thingsToCheck;
  const others = destinations.filter((o) => o.slug !== d.slug);

  return (
    <>
      <PageHero
        id="dest-h"
        image={d.image.src}
        imagePosition={d.image.position}
        crumbs={[{ label: "Destinations", href: "/destinations" }, { label: d.name }]}
        eyebrow={<><FlagChip code={d.code} />{d.long}</>}
        title={`Study in ${d.name}`}
        lead={d.intro}
      >
        <Link href="/eligibility?goal=study" className={cn(buttonVariants({ variant: "gold", size: "lg" }), "md:px-7")}>
          Check Your Eligibility
        </Link>
        <Link href={`/contact?service=${encodeURIComponent("Student Visa")}`} className={buttonVariants({ variant: "ghostLight", size: "lg" })}>
          Talk to a consultant
        </Link>
      </PageHero>

      <div className="container-page flex flex-col gap-14 py-14 md:gap-[72px] md:py-[88px]">
        <section aria-labelledby="why-dest-h">
          <Reveal y={16}>
            <p className="mb-2 text-[13px] font-semibold tracking-[.08em] text-primary uppercase">Why {d.name}</p>
            <h2 id="why-dest-h" className="mb-6 font-display text-[28px] font-bold text-heading md:mb-8 md:text-[36px]">
              What makes {d.name} a good choice
            </h2>
          </Reveal>
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {d.highlights.map((h) => (
              <StaggerItem key={h.title} className="flex h-full flex-col gap-2.5 rounded-xl border border-border bg-surface p-6">
                <span className="inline-flex size-10 items-center justify-center rounded-md bg-cream text-gold-text">
                  <CheckIcon size={18} strokeWidth={2.4} />
                </span>
                <h3 className="font-display text-lg font-semibold text-heading">{h.title}</h3>
                <p className="text-[15px] leading-normal text-muted">{h.desc}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </section>

        <section aria-labelledby="dest-services-h">
          <Reveal y={16}>
            <h2 id="dest-services-h" className="mb-6 font-display text-[28px] font-bold text-heading md:mb-8 md:text-[36px]">
              How we can help with {d.name}
            </h2>
          </Reveal>
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {relatedServices.map((s) => (
              <StaggerItem key={s.slug}>
                <ServiceCard service={s} />
              </StaggerItem>
            ))}
          </Stagger>
        </section>

        <section aria-labelledby="checks-h" className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
          <Reveal className="rounded-3xl bg-background-alt p-6 md:p-8">
            <h2 id="checks-h" className="mb-2 font-display text-[26px] font-bold text-heading md:text-[30px]">Things to check early</h2>
            <p className="mb-5 text-[15px] text-muted">
              Requirements change and differ by course — we’ll confirm the current position for {d.name} at your free consultation.
            </p>
            <ul className="flex flex-col gap-3">
              {checks.map((c) => (
                <li key={c} className="flex items-start gap-3 rounded-lg bg-surface px-4 py-3 text-[15px] text-muted-strong">
                  <CheckIcon size={18} strokeWidth={2.4} className="mt-0.5 text-primary" />
                  {c}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1} className="rounded-3xl border border-border bg-surface p-6 md:p-8">
            <h2 className="mb-6 font-display text-[26px] font-bold text-heading md:text-[30px]">Your journey with us</h2>
            <ol className="flex flex-col gap-5">
              {steps.map((st, i) => (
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
        </section>

        <section aria-labelledby="other-h">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <Reveal y={16}>
              <h2 id="other-h" className="font-display text-[26px] font-bold text-heading md:text-[32px]">Other destinations</h2>
            </Reveal>
            <Link href="/destinations" className="inline-flex min-h-11 items-center gap-2 font-semibold">
              All destinations <ArrowRightIcon size={16} />
            </Link>
          </div>
          <Stagger stagger={0.05} className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {others.map((o) => (
              <StaggerItem key={o.slug}>
                <Link
                  href={`/destinations/${o.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface text-heading no-underline transition-[transform,box-shadow] duration-200 hover:text-heading hover:shadow-card motion-safe:hover:-translate-y-1"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-deep">
                    {o.image && (
                      <Image
                        src={o.image.src}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 170px, (min-width: 640px) 25vw, 50vw"
                        placeholder="blur"
                        className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                        style={{ objectPosition: o.image.position }}
                      />
                    )}
                  </div>
                  <span className="flex items-center gap-2 p-3 text-sm font-semibold">
                    <FlagChip code={o.code} />
                    {o.name}
                  </span>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </section>

        <ConsultCta />
      </div>
    </>
  );
}
