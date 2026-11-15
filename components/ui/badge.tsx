import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
  {
    variants: {
      variant: {
        mint: "bg-mint text-mint-foreground",
        cream: "bg-cream text-gold-text",
        info: "bg-info-bg text-info",
        error: "bg-error-bg text-error",
        gold: "bg-gold font-bold text-deep",
        featured: "bg-deep text-gold-light",
        neutral: "bg-[#EEEDE9] text-[#4A4F4C]",
      },
    },
    defaultVariants: { variant: "mint" },
  },
);

export function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
