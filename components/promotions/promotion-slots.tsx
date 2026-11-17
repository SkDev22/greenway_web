"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BannerBar, PopupCard } from "@/components/promotions/popup-card";
import type { PublicPromotion } from "@/lib/cms/schema";
import type { IeltsOverview } from "@/lib/ielts";

/*
 * Shows promotions from Admin → Promotions. Pages are cached, so the browser decides what is
 * live right now (start/end times), which page it belongs on, and whether this visitor has
 * already seen it (frequency). Nothing renders until after the page loads.
 */

const SHOW_DELAY_MS = 800;

function liveNow(p: PublicPromotion, pathname: string) {
  const now = Date.now();
  if (p.startsAt && Date.parse(p.startsAt) > now) return false;
  if (p.endsAt && Date.parse(p.endsAt) <= now) return false;
  return p.pages === "all" || pathname === "/";
}

/** Storage can be unavailable (private mode, blocked cookies): fail open. */
function storage(kind: "local" | "session") {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function alreadySeen(p: PublicPromotion) {
  const key = `gvc-popup-${p.id}-${p.version}`;
  if (p.frequency === "every_visit") return false;
  if (p.frequency === "once_per_session") return storage("session")?.getItem(key) === "1";
  const last = Number(storage("local")?.getItem(key) ?? 0);
  return Date.now() - last < 24 * 60 * 60 * 1000;
}

function markSeen(p: PublicPromotion) {
  const key = `gvc-popup-${p.id}-${p.version}`;
  try {
    if (p.frequency === "once_per_session") storage("session")?.setItem(key, "1");
    if (p.frequency === "once_per_day") storage("local")?.setItem(key, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export function PromoBannerSlot({ promos }: { promos: PublicPromotion[] }) {
  const pathname = usePathname();
  const [banner, setBanner] = useState<Extract<PublicPromotion, { kind: "banner" }> | null>(null);

  useEffect(() => {
    const b = promos.find((p): p is Extract<PublicPromotion, { kind: "banner" }> => p.kind === "banner" && liveNow(p, pathname));
    const dismissed = b && storage("local")?.getItem(`gvc-banner-${b.id}-${b.version}`) === "1";
    setBanner(b && !dismissed ? b : null);
  }, [promos, pathname]);

  if (!banner) return null;
  return (
    <BannerBar
      {...banner.content}
      onDismiss={() => {
        try {
          storage("local")?.setItem(`gvc-banner-${banner.id}-${banner.version}`, "1");
        } catch {
          /* ignore */
        }
        setBanner(null);
      }}
    />
  );
}

export function PromoPopupSlot({ promos, ielts }: { promos: PublicPromotion[]; ielts: IeltsOverview }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const [popup, setPopup] = useState<Extract<PublicPromotion, { kind: "popup" }> | null>(null);

  // Pick the popup for this page (first live one that this visitor hasn't just seen)
  useEffect(() => {
    const p = promos.find((x): x is Extract<PublicPromotion, { kind: "popup" }> => x.kind === "popup" && liveNow(x, pathname) && !alreadySeen(x));
    setPopup(p ?? null);
  }, [promos, pathname]);

  useEffect(() => {
    if (!popup) return;
    const timer = setTimeout(() => {
      const dialog = ref.current;
      if (!dialog || dialog.open) return;
      dialog.showModal();
      markSeen(popup);
      document.documentElement.style.overflow = "hidden";
    }, SHOW_DELAY_MS);
    return () => {
      clearTimeout(timer);
      document.documentElement.style.overflow = "";
    };
  }, [popup]);

  if (!popup) return null;
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="promo-popup-h"
      onClose={() => {
        document.documentElement.style.overflow = "";
        setPopup(null);
      }}
      // Clicking the dimmed backdrop (outside the panel) closes it
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-220 overflow-hidden rounded-2xl border border-white/60 bg-transparent p-0 text-foreground shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] backdrop:bg-[#08241A]/75 backdrop:backdrop-blur-sm open:motion-safe:animate-popup-in"
    >
      <PopupCard content={popup.content} ielts={ielts} onClose={close} className="max-h-[calc(100dvh-32px)]" />
    </dialog>
  );
}
