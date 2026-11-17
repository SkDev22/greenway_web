"use client";

import { useEffect, useRef } from "react";
import Image, { type StaticImageData } from "next/image";
import graduatePhoto from "@/public/images/ielts-graduate.png";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, CloseIcon } from "@/components/icons";
import { useContact } from "@/components/site/site-data";
import { ieltsHeadline, type IeltsOverview } from "@/lib/ielts";

/**
 * IELTS new-batch popup, shown every time the home page loads.
 * Uses the native <dialog> (top layer, focus trap, Esc to close, inert page behind).
 */

// Photo for the left panel. Set to null to show the branded green panel instead.
const PHOTO: StaticImageData | null = graduatePhoto;

// Shown on every home-page load, after this short delay.
const SHOW_DELAY_MS = 800;

const features = [
  { title: "Professional IELTS Trainers", desc: "Learn with experienced instructors" },
  { title: "Complete IELTS Preparation", desc: "Listening, Reading, Writing & Speaking" },
  { title: "Mock Examinations", desc: "Practice tests and individual feedback" },
  { title: "Limited Seats Available", desc: "Register early to secure your place" },
];

export function IeltsPopup({ ielts }: { ielts: IeltsOverview }) {
  const contact = useContact();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const dialog = ref.current;
      if (!dialog || dialog.open) return;
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    }, SHOW_DELAY_MS);
    return () => {
      clearTimeout(timer);
      document.documentElement.style.overflow = "";
    };
  }, []);

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="ielts-popup-h"
      aria-describedby="ielts-popup-desc"
      onClose={() => (document.documentElement.style.overflow = "")}
      // Clicking the dimmed backdrop (the dialog element itself, outside the panel) closes it
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-220 overflow-hidden rounded-2xl border border-white/60 bg-transparent p-0 text-foreground shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] backdrop:bg-[#08241A]/75 backdrop:backdrop-blur-sm open:motion-safe:animate-popup-in"
    >
      <div className="grid max-h-[calc(100dvh-32px)] overflow-y-auto md:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] md:overflow-hidden">
        {/* Left: photo + brand message */}
        <div className="relative hidden min-h-120 overflow-hidden bg-deep md:block">
          {PHOTO ? (
            // Anchored to the top so the face and cap stay above the text overlay
            <Image src={PHOTO} alt="" fill sizes="(min-width: 768px) 410px, 0px" placeholder="blur" className="object-cover object-top" />
          ) : (
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#2E6B50_0%,#0B3B2C_60%)]">
              <div className="absolute -top-16 -left-16 size-72 rounded-full border border-white/10" />
              <div className="absolute top-24 -right-15 size-48 rounded-full border border-white/10" />
            </div>
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgb(11_59_44/0.14)_0%,rgb(11_59_44/0)_28%,rgb(11_59_44/0.85)_68%,#0B3B2C_100%)]" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-8">
            <span className="text-xs font-semibold tracking-[.16em] text-gold-light uppercase">Greenway Visa Center</span>
            <p className="font-display text-[32px] leading-[1.1] font-bold text-white">Your International Journey Starts Here</p>
            <span aria-hidden="true" className="h-0.75 w-12 rounded-full bg-gold" />
            <p className="max-w-70 text-sm leading-relaxed text-on-deep-muted">
              Professional guidance for your international education journey.
            </p>
          </div>
        </div>

        {/* Right: IELTS offer */}
        <div className="relative flex flex-col bg-[linear-gradient(135deg,#FFFFFF_0%,#F4F8F5_55%,#E6F2EA_100%)] px-6 pt-12 pb-5 sm:px-8 md:px-10 md:pt-12 md:pb-7">
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            autoFocus
            className="absolute top-4 right-4 inline-flex size-11 items-center justify-center rounded-full border border-border bg-white text-heading shadow-sm hover:bg-mint md:top-5 md:right-5"
          >
            <CloseIcon size={20} strokeWidth={2.4} />
          </button>

          <span className="flex items-center gap-3 text-xs font-bold tracking-[.16em] text-primary uppercase">
            <span aria-hidden="true" className="h-px w-8 bg-gold" />
            New Batch Registration
          </span>
          <h2 id="ielts-popup-h" className="mt-2.5 font-display text-[30px] leading-[1.05] font-bold text-heading sm:text-[38px]">
            IELTS Preparation <span className="block text-primary">Classes</span>
          </h2>
          <span aria-hidden="true" className="mt-4 h-0.5 w-16 rounded-full bg-[linear-gradient(90deg,#C8962E,#F2C76B)]" />
          <p id="ielts-popup-desc" className="mt-4 text-sm leading-relaxed text-muted">
            Achieve your target IELTS score with professional training, individual guidance and comprehensive exam preparation.
          </p>
          {/* Live from Admin → IELTS: next batch date and seats, or "announced soon" */}
          <p className="mt-3 inline-flex items-center gap-2 self-start rounded-full bg-mint px-3 py-1.5 text-[13px] font-semibold text-mint-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            {ieltsHeadline(ielts)}
          </p>

          <ul className="mt-5 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                  <CheckIcon size={12} strokeWidth={3} />
                </span>
                <span>
                  <strong className="block text-sm text-heading">{f.title}</strong>
                  <span className="text-xs text-muted">{f.desc}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-border bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="text-[11px] font-semibold tracking-[.14em] text-muted uppercase">Call for registration</span>
              <a href={contact.phoneHref} className="block font-display text-[22px] font-bold tracking-wide text-heading no-underline hover:text-primary">
                {contact.phoneDisplay}
              </a>
            </div>
            <Link
              href="/contact?service=IELTS%20Preparation"
              onClick={close}
              className="inline-flex h-11 items-center justify-center gap-2.5 rounded-md bg-[linear-gradient(135deg,#0B3B2C,#17804A)] px-5 text-sm font-bold tracking-[.08em] text-white uppercase no-underline shadow-[0_12px_24px_-12px_rgb(23_128_74/0.8)] transition-transform hover:text-white motion-safe:hover:-translate-y-px"
            >
              Contact us
              <ArrowRightIcon size={18} />
            </Link>
          </div>

          <span className="mt-4 text-center text-[11px] tracking-[.2em] text-muted/80 uppercase">Greenway Visa Center</span>
        </div>
      </div>
    </dialog>
  );
}
