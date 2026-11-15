import Link from "next/link";
import { ArrowRightIcon, categoryIcons } from "@/components/icons";
import type { Service } from "@/lib/services";

/** Card linking to a service page. Whole card is clickable via the title link overlay. */
export function ServiceCard({ service }: { service: Service }) {
  const Icon = categoryIcons[service.icon];
  return (
    <article className="group relative flex h-full flex-col gap-3.5 rounded-xl border border-border bg-surface p-6 transition-[transform,box-shadow,border-color] duration-200 hover:border-primary/50 hover:shadow-card motion-safe:hover:-translate-y-1">
      <span className="inline-flex size-12 items-center justify-center rounded-[14px] bg-mint text-primary">
        <Icon size={24} />
      </span>
      <h3 className="font-display text-xl font-semibold">
        <Link href={`/services/${service.slug}`} className="text-heading no-underline after:absolute after:inset-0 hover:text-primary">
          {service.title}
        </Link>
      </h3>
      <p className="flex-1 text-[15px] leading-normal text-muted">{service.short}</p>
      <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-primary">
        Learn more <ArrowRightIcon size={16} className="transition-transform motion-safe:group-hover:translate-x-1" />
      </span>
    </article>
  );
}
