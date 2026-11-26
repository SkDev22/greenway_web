import Image from "next/image";
import Link from "next/link";
import markImage from "@/public/images/Logos/greenway-mark.png";
import { cn } from "@/lib/utils";

/*
 * The Greenway Visa Center emblem (the "G" with the path and door), cut from public/images/Logos/Logo_02.png.
 * The name beside it is real text, so it stays sharp and readable at any size.
 * The full logos (Logo_01 wide, Logo_02 square) are kept in public/images/Logos for print and social media.
 */

/** The emblem alone. `onDark` puts it on a white tile so the green stays visible on dark green backgrounds. */
export function BrandMark({ size = 40, onDark = false, className }: { size?: number; onDark?: boolean; className?: string }) {
  if (onDark) {
    return (
      <span
        className={cn("inline-flex shrink-0 items-center justify-center rounded-[10px] bg-white", className)}
        style={{ width: size, height: size, padding: Math.round(size * 0.1) }}
      >
        <Image src={markImage} alt="" width={size} height={size} className="size-full object-contain" priority />
      </span>
    );
  }
  return <Image src={markImage} alt="" width={size} height={size} className={cn("shrink-0 object-contain", className)} style={{ width: size, height: size }} priority />;
}

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Greenway Visa Center home"
      className={cn("flex items-center gap-2 text-heading no-underline hover:text-heading md:gap-2.5", className)}
    >
      <BrandMark size={compact ? 36 : 40} className={compact ? undefined : "md:size-11!"} />
      <span className="flex flex-col leading-[1.05]">
        <span className={cn("font-display font-bold", compact ? "text-base" : "text-base md:text-lg")}>Greenway</span>
        {!compact && <span className="text-[10px] tracking-[.14em] text-muted uppercase md:text-xs">Visa Center</span>}
      </span>
    </Link>
  );
}
