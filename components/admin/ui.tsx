import { cn } from "@/lib/utils";

/* Small building blocks shared by console pages. */

export const adminControl =
  "h-11 rounded-[10px] border border-[#DAD5C8] bg-white px-3 text-sm text-ink focus:border-primary focus:shadow-[0_0_0_3px_rgb(23_128_74/0.18)] focus:outline-none disabled:bg-[#F1EFEA] disabled:text-muted";

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[28px] leading-tight text-heading md:text-[30px]">{title}</h1>
        {description && <p className="mt-1 max-w-[680px] text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, description, children, className, id }: { title?: string; description?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} aria-label={title} className={cn("rounded-2xl border border-[#E6E2D8] bg-white p-5 md:p-6", className)}>
      {title && <h2 className="font-display text-xl text-heading">{title}</h2>}
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className={cn(title || description ? "mt-4" : undefined)}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-[#E6E2D8] bg-white p-4">
      <span className="text-[13px] text-muted">{label}</span>
      <strong className="block font-display text-[28px] text-heading">{value}</strong>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}

export function Notice({ tone = "info", children, className }: { tone?: "info" | "warning" | "error" | "success"; children: React.ReactNode; className?: string }) {
  const tones = {
    info: "border-[#C9DDF0] bg-info-bg text-[#1D4E7A]",
    warning: "border-[#EAD9A8] bg-cream text-gold-text",
    error: "border-error-border bg-error-bg text-error-foreground",
    success: "border-[#BFE0CC] bg-mint text-mint-foreground",
  } as const;
  return <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-[14px] border px-4 py-3 text-sm", tones[tone], className)}>{children}</div>;
}

/** Times are stored in UTC; staff work in Sri Lanka time. */
export function formatDateTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
}
