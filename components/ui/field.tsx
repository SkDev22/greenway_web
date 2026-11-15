import { cn } from "@/lib/utils";
import { AlertCircleIcon } from "@/components/icons";

export const inputClass =
  "h-[52px] w-full rounded-md border border-border-strong bg-surface px-3.5 text-base text-foreground placeholder:text-muted/80 focus:border-[1.5px] focus:border-primary focus:shadow-[0_0_0_4px_rgb(23_128_74/0.18)] focus:outline-none aria-invalid:border-[1.5px] aria-invalid:border-error aria-invalid:bg-error-bg disabled:border-[#E1DED6] disabled:bg-[#F1EFEA] disabled:text-[#6B756F]";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  errorId,
  children,
  className,
}: {
  label: React.ReactNode;
  htmlFor: string;
  hint?: React.ReactNode;
  error?: string;
  errorId?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label} {hint && <span className="font-normal text-muted">{hint}</span>}
      </label>
      {children}
      {error && (
        <span id={errorId} className="flex items-center gap-1.5 text-[13px] text-error">
          <AlertCircleIcon size={14} strokeWidth={2.2} />
          {error}
        </span>
      )}
    </div>
  );
}

/** Pill-shaped radio option; highlights when its input is checked. */
export function RadioPill({
  name,
  value,
  defaultChecked,
  children,
  className,
}: {
  name: string;
  value: string;
  defaultChecked?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-md border border-border-strong bg-surface px-4 text-[15px] has-checked:border-[1.5px] has-checked:border-primary has-checked:bg-mint has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-gold",
        className,
      )}
    >
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="size-[18px] accent-primary focus-visible:outline-none" />
      {children}
    </label>
  );
}
