"use client";

import { forwardRef } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { cn } from "@/lib/utils";

/**
 * Cloudflare Turnstile bot check. Inside a <form> it adds a hidden "cf-turnstile-response" input
 * automatically; outside a form, read the token from onSuccess.
 * Renders nothing when NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set (the server then skips the check too).
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export type TurnstileHandle = TurnstileInstance;

export const turnstileEnabled = Boolean(SITE_KEY);

export const TurnstileField = forwardRef<
  TurnstileInstance | undefined,
  {
    onToken?: (token: string | null) => void;
    /** Cloudflare's error code when the widget can't run, e.g. 110200 = this address isn't in the widget's hostname list */
    onWidgetError?: (code: string) => void;
    className?: string;
  }
>(function TurnstileField({ onToken, onWidgetError, className }, ref) {
  if (!SITE_KEY) return null;
  return (
    <Turnstile
      ref={ref}
      siteKey={SITE_KEY}
      onSuccess={(t) => onToken?.(t)}
      onExpire={() => onToken?.(null)}
      onError={(code) => {
        onToken?.(null);
        onWidgetError?.(String(code || "unknown"));
      }}
      options={{ size: "flexible", theme: "light", appearance: "interaction-only" }}
      className={cn("min-h-0", className)}
    />
  );
});
