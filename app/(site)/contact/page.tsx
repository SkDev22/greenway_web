import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact/contact-form";
import { LocationMap } from "@/components/site/location-map";
import { buttonVariants } from "@/components/ui/button";
import {
  ArrowUpRightIcon,
  ClockIcon,
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { announceableClosures, getBookableBatches, getContact, getUpcomingClosures } from "@/lib/settings";
import { formatDateRange } from "@/lib/ielts";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/motion";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contact our visa consultants in Kurunegala",
  description: "Visit, call or message Greenway Visa Center. Most enquiries get a reply within one working day.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const contact = await getContact();
  const closures = announceableClosures(await getUpcomingClosures(), 21);
  const ieltsBatches = await getBookableBatches();
  const { service } = await searchParams;

  const cards = [
    { href: "#map", Icon: MapPinIcon, k: "Address", v: contact.address },
    { href: contact.phoneHref, Icon: PhoneIcon, k: "Phone", v: contact.phoneDisplay },
    { href: `mailto:${contact.email}`, Icon: MailIcon, k: "Email", v: contact.email },
  ];

  return (
    <div className="container-page pt-6 pb-10 md:pb-[88px]">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm">
        <ol className="flex gap-2 text-muted">
          <li><Link href="/">Home</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">Contact</li>
        </ol>
      </nav>
      <Reveal immediate y={20}>
        <h1 className="mb-2.5 font-display text-[clamp(36px,4.5vw,56px)] leading-[1.05] font-bold tracking-[-.02em] text-heading">
          Contact our visa consultants in Kurunegala
        </h1>
        <p className="mb-9 max-w-[720px] text-lg text-pretty text-muted">Visit, call or message us. Most enquiries get a reply within one working day.</p>
      </Reveal>

      <Stagger immediate delay={0.15} className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 wide:grid-cols-4">
        {cards.map(({ href, Icon, k, v }) => (
          <StaggerItem key={k}>
          <a href={href} className="flex h-full flex-col gap-2 rounded-[18px] border border-border bg-surface p-5 text-foreground no-underline transition-[transform,box-shadow,border-color] duration-200 hover:border-primary hover:text-foreground hover:shadow-card motion-safe:hover:-translate-y-1">
            <span className="inline-flex size-11 items-center justify-center rounded-md bg-mint text-primary"><Icon size={22} /></span>
            <strong className="text-[13px] tracking-[.06em] text-muted uppercase">{k}</strong>
            {/* Break inside a word only when it can't fit at all (long email addresses on phones), never "Kurunegal|a" */}
            <span className="text-base font-semibold [overflow-wrap:anywhere] text-heading">{v}</span>
          </a>
          </StaggerItem>
        ))}
        <StaggerItem className="flex flex-col gap-2 rounded-[18px] bg-deep p-5 text-white">
          <span className="inline-flex size-11 items-center justify-center rounded-md bg-gold-light/16 text-gold-light"><ClockIcon size={22} /></span>
          <strong className="text-[13px] tracking-[.06em] text-on-deep-soft uppercase">Opening hours</strong>
          <span className="text-base font-semibold">{contact.hours}</span>
          {contact.hoursNote && <span className="text-sm text-on-deep-soft">{contact.hoursNote}</span>}
          {closures.map((c) => (
            <span key={c.id} className="mt-1 rounded-lg bg-gold-light/14 px-2.5 py-1.5 text-[13px] font-semibold text-gold-light">
              Closed {formatDateRange(c.startsOn, c.endsOn)}: {c.message}
            </span>
          ))}
        </StaggerItem>
      </Stagger>

      <div className="grid grid-cols-1 items-start gap-8 wide:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
        <Reveal as="section" delay={0.1} y={32} className="rounded-2xl border border-border bg-surface p-5 md:p-8">
          <ContactForm defaultService={service} ieltsBatches={ieltsBatches} />
        </Reveal>

        <aside aria-label="Social and quick contact" className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-2xl bg-cream p-6">
            <h2 className="font-display text-[22px] text-heading">Prefer to chat?</h2>
            <p className="text-[15px] text-cream-foreground">
              Most families reach us on WhatsApp. Send a message to <span className="whitespace-nowrap">{contact.whatsappDisplay}</span> and a consultant replies during office hours.
            </p>
            <a href={contact.whatsappHref} className={buttonVariants({ variant: "whatsapp", size: "cta", block: true })}>
              <WhatsAppIcon size={20} />
              WhatsApp a consultant
            </a>
            <div className="flex gap-2 empty:hidden">
              {[
                { label: "Facebook", href: contact.facebookHref, Icon: FacebookIcon },
                { label: "Instagram", href: contact.instagramHref, Icon: InstagramIcon },
                { label: "TikTok", href: contact.tiktokHref, Icon: TikTokIcon },
              ]
                // Hidden until real profile URLs are set in lib/site.ts
                .filter((s) => s.href.startsWith("http"))
                .map(({ label, href, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md border border-[#D9C7A0] bg-surface font-semibold text-heading no-underline hover:text-heading">
                  <Icon size={18} />
                  {label}
                </a>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2.5 rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-[22px] text-heading">Ready to plan?</h2>
            <p className="text-[15px] text-muted">Pick a time that suits you. In office or online.</p>
            <Link href="/#book" className={buttonVariants({ variant: "accent", size: "cta", block: true })}>
              Book a free consultation
            </Link>
          </div>
        </aside>
      </div>

      <section id="map" aria-labelledby="map-h" className="mt-10 scroll-mt-24">
        <h2 id="map-h" className="mb-4 font-display text-[28px] text-heading">Find our office</h2>
        <LocationMap loadOn="lazy" className="h-[360px] rounded-2xl md:h-[440px]">
          <div className="absolute right-5 bottom-5 left-5 flex max-w-max flex-wrap items-center gap-4 rounded-lg bg-white px-[18px] py-4 text-sm text-ink shadow-[0_20px_40px_-20px_rgb(11_59_44/0.35)]">
            <span>
              <strong className="block text-deep">{contact.name}</strong>
              <span className="text-[#4A5A52]">No 67 Colombo Road, Kurunegala</span>
            </span>
            <a href={contact.mapsHref} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "deep", size: "md" }), "px-[18px]")}>
              Get directions
              <ArrowUpRightIcon size={16} />
            </a>
          </div>
        </LocationMap>
      </section>
    </div>
  );
}
