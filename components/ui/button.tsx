import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Button variants from the design system: default · outline · accent · ghost · whatsapp.
// Use `buttonVariants()` on <Link>/<a>, or <Button> for real <button>s.
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold no-underline transition-[transform,background-color,box-shadow] duration-150 motion-safe:hover:-translate-y-px disabled:pointer-events-none disabled:bg-disabled disabled:text-disabled-foreground disabled:shadow-none aria-disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-on-primary hover:bg-primary-hover hover:text-on-primary hover:shadow-[0_10px_20px_-10px_rgb(23_128_74/0.8)]",
        deep: "bg-deep text-white hover:text-white",
        gold: "bg-gold-light font-bold text-deep hover:bg-gold-hover hover:text-deep focus-visible:outline-deep",
        accent: "bg-gold font-bold text-deep hover:text-deep",
        outline: "border-[1.5px] border-heading bg-surface text-heading hover:bg-mint hover:text-heading",
        ghostLight: "border-[1.5px] border-white/85 bg-white/8 text-white hover:bg-white/15 hover:text-white",
        lineLight: "border border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white",
        whatsapp: "bg-whatsapp text-white hover:text-white",
        link: "bg-transparent px-2 text-primary underline",
      },
      size: {
        sm: "h-11 rounded-[10px] px-3.5 text-sm",
        md: "h-12 rounded-md px-5 text-[15px]",
        cta: "h-[52px] rounded-[14px] px-5 text-[15px]",
        lg: "h-14 rounded-[14px] px-6 text-base",
      },
      block: { true: "flex w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export function Button({
  className,
  variant,
  size,
  block,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & ButtonVariantProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size, block }), className)} {...props} />;
}
