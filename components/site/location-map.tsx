"use client";

import { useState } from "react";
import { MapPinSolidIcon } from "@/components/icons";
import { useContact } from "@/components/site/site-data";
import { cn } from "@/lib/utils";

/**
 * Google Maps embed for the office location.
 * - loadOn="lazy": the iframe loads when it scrolls near the viewport.
 * - loadOn="click": shows a placeholder with a "Show map" button (saves mobile data).
 * Anything passed as children (e.g. a "Get directions" card) is layered on top.
 */
export function LocationMap({
  loadOn = "lazy",
  className,
  children,
}: {
  loadOn?: "lazy" | "click";
  className?: string;
  children?: React.ReactNode;
}) {
  const contact = useContact();
  const [loaded, setLoaded] = useState(loadOn === "lazy");

  return (
    <div className={cn("relative overflow-hidden bg-[#E5E3DF]", className)}>
      {loaded ? (
        <iframe
          src={contact.mapEmbedSrc}
          title={`Map showing ${contact.name}, ${contact.address}`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <div className="ph absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center">
          <MapPinSolidIcon size={44} className="text-primary" />
          <span className="font-semibold text-heading">{contact.address}</span>
          <button
            type="button"
            onClick={() => setLoaded(true)}
            className="inline-flex h-11 items-center rounded-md border border-border-strong bg-surface px-4 text-sm font-semibold text-heading shadow-sm hover:border-primary"
          >
            Show map
          </button>
        </div>
      )}
      {children}
    </div>
  );
}
