import Link from "next/link";
import { GlobeIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
// import Image from "next/image";
// import LOGO from "@/public/images/LOGO.png";

export function Brand({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Greenway Visa Center home"
      className={cn(
        "flex items-center gap-2.5 text-heading no-underline hover:text-heading",
        className,
      )}
    >
      {/* <Image
        src={LOGO}
        alt=""
        fill
        sizes=""
        // placeholder="blur"
        
        className=""
        style={{}}
      /> */}
      <span
        className={cn(
          "inline-flex items-center justify-center bg-deep text-gold-light",
          compact
            ? "size-9 rounded-[10px]"
            : "size-9 rounded-[10px] md:size-10 md:rounded-md",
        )}
      >
        <GlobeIcon size={compact ? 20 : 22} />
      </span>
      <span className="flex flex-col leading-[1.05]">
        <span
          className={cn(
            "font-display font-bold",
            compact ? "text-base" : "text-base md:text-lg",
          )}
        >
          Greenway
        </span>
        {!compact && (
          <span className="text-[10px] tracking-[.14em] text-muted uppercase md:text-xs">
            Visa Center
          </span>
        )}
      </span>
    </Link>
  );
}
