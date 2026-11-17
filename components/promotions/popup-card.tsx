"use client";

import Image from "next/image";
import Link from "next/link";
import graduatePhoto from "@/public/images/ielts-graduate.png";
import { ArrowRightIcon, CheckIcon, CloseIcon } from "@/components/icons";
import { useContact } from "@/components/site/site-data";
import { mediaUrl, type PopupContent } from "@/lib/cms/schema";
import { ieltsHeadline, type IeltsOverview } from "@/lib/ielts";
import { cn } from "@/lib/utils";

/**
 * The popup's contents. Used inside the real <dialog> on the website and, unchanged,
 * as the live preview in Admin → Promotions.
 */
export function PopupCard({ content: c, ielts, onClose, headingId = "promo-popup-h", className }: {
  content: PopupContent;
  ielts: IeltsOverview;
  onClose?: () => void;
  headingId?: string;
  className?: string;
}) {
  const contact = useContact();
  const showPanel = c.imageMode !== "none" || c.panelTitle || c.panelText;

  return (
    <div className={cn("grid overflow-y-auto md:overflow-hidden", showPanel && "md:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]", className)}>
      {/* Left: photo + brand message (tablet and desktop) */}
      {showPanel && (
        <div className="relative hidden min-h-120 overflow-hidden bg-deep md:block">
          {c.imageMode === "default" && (
            // Anchored to the top so the face and cap stay above the text overlay
            <Image src={graduatePhoto} alt="" fill sizes="(min-width: 768px) 410px, 0px" placeholder="blur" className="object-cover object-top" />
          )}
          {c.imageMode === "custom" && c.image && (
            <Image src={mediaUrl(c.image.id)} alt={c.image.alt} fill sizes="(min-width: 768px) 410px, 0px" className="object-cover object-top" />
          )}
          {c.imageMode === "none" && (
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#2E6B50_0%,#0B3B2C_60%)]">
              <div className="absolute -top-16 -left-16 size-72 rounded-full border border-white/10" />
              <div className="absolute top-24 -right-15 size-48 rounded-full border border-white/10" />
            </div>
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgb(11_59_44/0.14)_0%,rgb(11_59_44/0)_28%,rgb(11_59_44/0.85)_68%,#0B3B2C_100%)]" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-8">
            {c.panelEyebrow && <span className="text-xs font-semibold tracking-[.16em] text-gold-light uppercase">{c.panelEyebrow}</span>}
            {c.panelTitle && <p className="font-display text-[32px] leading-[1.1] font-bold text-white">{c.panelTitle}</p>}
            <span aria-hidden="true" className="h-0.75 w-12 rounded-full bg-gold" />
            {c.panelText && <p className="max-w-70 text-sm leading-relaxed text-on-deep-muted">{c.panelText}</p>}
          </div>
        </div>
      )}

      {/* Right: the offer */}
      <div className="relative flex flex-col bg-[linear-gradient(135deg,#FFFFFF_0%,#F4F8F5_55%,#E6F2EA_100%)] px-6 pt-12 pb-5 sm:px-8 md:px-10 md:pt-12 md:pb-7">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            autoFocus
            className="absolute top-4 right-4 inline-flex size-11 items-center justify-center rounded-full border border-border bg-white text-heading shadow-sm hover:bg-mint md:top-5 md:right-5"
          >
            <CloseIcon size={20} strokeWidth={2.4} />
          </button>
        )}

        {c.eyebrow && (
          <span className="flex items-center gap-3 text-xs font-bold tracking-[.16em] text-primary uppercase">
            <span aria-hidden="true" className="h-px w-8 bg-gold" />
            {c.eyebrow}
          </span>
        )}
        <h2 id={headingId} className="mt-2.5 pr-10 font-display text-[30px] leading-[1.05] font-bold text-heading sm:text-[38px]">
          {c.title} {c.titleAccent && <span className="block text-primary">{c.titleAccent}</span>}
        </h2>
        <span aria-hidden="true" className="mt-4 h-0.5 w-16 rounded-full bg-[linear-gradient(90deg,#C8962E,#F2C76B)]" />
        {c.text && <p id={`${headingId}-desc`} className="mt-4 text-sm leading-relaxed text-muted">{c.text}</p>}
        {c.showIeltsBatch && (
          // Live from Admin → IELTS: next batch date and seats, or "announced soon"
          <p className="mt-3 inline-flex items-center gap-2 self-start rounded-full bg-mint px-3 py-1.5 text-[13px] font-semibold text-mint-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            {ieltsHeadline(ielts)}
          </p>
        )}

        {c.bullets.length > 0 && (
          <ul className="mt-5 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
            {c.bullets.map((f, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                  <CheckIcon size={12} strokeWidth={3} />
                </span>
                <span>
                  <strong className="block text-sm text-heading">{f.title}</strong>
                  {f.desc && <span className="text-xs text-muted">{f.desc}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}

        {(c.showPhone || (c.ctaLabel && c.ctaHref)) && (
          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-border bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            {c.showPhone ? (
              <div>
                {c.phoneLabel && <span className="text-[11px] font-semibold tracking-[.14em] text-muted uppercase">{c.phoneLabel}</span>}
                <a href={contact.phoneHref} className="block font-display text-[22px] font-bold tracking-wide text-heading no-underline hover:text-primary">
                  {contact.phoneDisplay}
                </a>
              </div>
            ) : <span />}
            {c.ctaLabel && c.ctaHref && (
              <Link
                href={c.ctaHref}
                onClick={onClose}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-md bg-[linear-gradient(135deg,#0B3B2C,#17804A)] px-5 text-sm font-bold tracking-[.08em] text-white uppercase no-underline shadow-[0_12px_24px_-12px_rgb(23_128_74/0.8)] transition-transform hover:text-white motion-safe:hover:-translate-y-px"
              >
                {c.ctaLabel}
                <ArrowRightIcon size={18} />
              </Link>
            )}
          </div>
        )}

        <span className="mt-4 text-center text-[11px] tracking-[.2em] text-muted/80 uppercase">{contact.name}</span>
      </div>
    </div>
  );
}

/** Thin bar above the header. */
export function BannerBar({ text, linkLabel, linkHref, tone, onDismiss }: { text: string; linkLabel: string; linkHref: string; tone: "deep" | "gold"; onDismiss?: () => void }) {
  return (
    <div role="region" aria-label="Announcement" className={cn("relative px-12 py-2.5 text-center text-sm", tone === "deep" ? "bg-deep text-white" : "bg-gold-light text-deep")}>
      <span className="font-semibold">{text}</span>
      {linkLabel && linkHref && (
        <Link href={linkHref} className={cn("ml-2 font-bold underline underline-offset-2", tone === "deep" ? "text-gold-light hover:text-white" : "text-deep hover:text-deep")}>
          {linkLabel}
        </Link>
      )}
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss announcement" className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full hover:bg-black/10">
          <CloseIcon size={16} />
        </button>
      )}
    </div>
  );
}
