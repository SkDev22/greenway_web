"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { SpinnerIcon } from "@/components/icons";
import { Notice } from "@/components/admin/ui";
import { authClient } from "@/lib/auth-client";
import { TurnstileField, turnstileEnabled, type TurnstileHandle } from "@/components/ui/turnstile-field";

/** Only follow same-site console paths after sign-in (no open redirects). */
function safeNext(next: string | null) {
  return next && next.startsWith("/admin") && !next.startsWith("//") && !next.startsWith("/admin/login") ? next : "/admin";
}

type ErrorLike = { status?: number; message?: string; code?: string } | null | undefined;

function signInMessage(error: ErrorLike) {
  if (error?.status === 429) return "Too many attempts. Please wait a minute and try again.";
  // The address in the browser isn't the one in BETTER_AUTH_URL (e.g. a per-deployment vercel.app link, or the
  // variable was changed without redeploying). Not the person's fault, so don't blame their password.
  if (/ORIGIN/.test(error?.code ?? "") || /origin/i.test(error?.message ?? ""))
    return "Sign-in isn't allowed from this web address. Open the site's main address and try again. If you're already on it, tell your admin. (INVALID_ORIGIN: check BETTER_AUTH_URL, then redeploy)";
  // Bot check (Turnstile) refused by the server. The code in brackets tells the admin what to fix (docs/DEPLOYMENT-GUIDE.md, Troubleshooting).
  if (error?.code === "MISSING_RESPONSE") return "The security check didn't finish. Refresh the page and try again. (MISSING_RESPONSE)";
  if (error?.code === "VERIFICATION_FAILED")
    return "The security check failed. Refresh the page and try again. If it keeps happening, tell your admin. (VERIFICATION_FAILED: check TURNSTILE_SECRET_KEY)";
  if (/captcha/i.test(`${error?.code ?? ""} ${error?.message ?? ""}`))
    return `The security check couldn't be completed. Please try again in a minute. (${error?.code || "CAPTCHA"})`;
  if (error?.code === "BANNED_USER" || /banned/i.test(error?.message ?? "")) return "This account has been disabled. Please contact an admin.";
  return "Email or password is incorrect.";
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  // Sent here by the console at the end of the day (components/admin/session-expiry.tsx)
  const ended = params.get("ended") === "1";
  const [step, setStep] = useState<"password" | "code">("password");
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);
  // Cloudflare Turnstile bot check (only when the site key is set; see lib/auth.ts)
  const [botToken, setBotToken] = useState<string | null>(null);
  const [botError, setBotError] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileHandle>(undefined);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step, useBackup]);

  const done = () => {
    router.replace(next);
    router.refresh();
  };

  async function onPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    // The bot check runs invisibly; don't send the sign-in until it has produced a token
    if (turnstileEnabled && !botToken) {
      if (botError) {
        return setError(
          `The security check couldn't load (Cloudflare error ${botError}). Refresh the page and try again. If it keeps happening, tell your admin.`,
        );
      }
      return setError("The security check is still running. Wait a second, then press Sign in again.");
    }
    setPending(true);
    setError(null);
    const { data, error } = await authClient.signIn.email(
      {
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      },
      turnstileEnabled ? { headers: { "x-captcha-response": botToken ?? "" } } : undefined,
    );
    setPending(false);
    if (error) {
      // A bot-check token works once; get a fresh one for the next try
      setBotToken(null);
      turnstileRef.current?.reset();
      return setError(signInMessage(error));
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return setStep("code");
    done();
  }

  async function onCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const code = String(form.get("code") ?? "").replace(/\s/g, "");
    const trustDevice = form.get("trust") === "on";
    setPending(true);
    setError(null);
    const { error } = useBackup
      ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice })
      : await authClient.twoFactor.verifyTotp({ code, trustDevice });
    setPending(false);
    if (error) {
      if (error.status === 429) return setError("Too many attempts. Please wait a minute and try again.");
      if (/expired|session|cookie/i.test(error.message ?? "")) {
        setStep("password");
        return setError("That took too long. Please sign in again.");
      }
      return setError(useBackup ? "That backup code isn't valid." : "That code isn't valid. Check your authenticator app and try again.");
    }
    done();
  }

  if (step === "code") {
    return (
      <form onSubmit={onCode} className="flex flex-col gap-4" noValidate>
        <div>
          <h1 className="font-display text-[26px] text-heading">Two-factor check</h1>
          <p className="mt-1 text-sm text-muted">
            {useBackup ? "Enter one of your backup codes. Each code works once." : "Enter the 6-digit code from your authenticator app."}
          </p>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Field label={useBackup ? "Backup code" : "Code"} htmlFor="code">
          <input
            ref={codeRef}
            key={useBackup ? "backup" : "totp"}
            id="code"
            name="code"
            inputMode={useBackup ? "text" : "numeric"}
            autoComplete="one-time-code"
            pattern={useBackup ? undefined : "[0-9 ]*"}
            maxLength={useBackup ? 32 : 7}
            placeholder={useBackup ? "xxxxx-xxxxx" : "123 456"}
            required
            className={`${inputClass} text-center font-mono text-xl tracking-[.3em]`}
          />
        </Field>
        <label className="flex items-center gap-2.5 text-sm text-muted">
          <input type="checkbox" name="trust" className="size-5 accent-primary" />
          Trust this device for 30 days
        </label>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <SpinnerIcon size={18} className="motion-safe:animate-spin" /> : null}
          {pending ? "Checking…" : "Verify"}
        </Button>
        <button type="button" onClick={() => { setUseBackup((b) => !b); setError(null); }} className="text-sm font-semibold text-primary underline">
          {useBackup ? "Use my authenticator app instead" : "Lost your phone? Use a backup code"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={onPassword} className="flex flex-col gap-4" noValidate>
      <div>
        <h1 className="font-display text-[26px] text-heading">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Use the email address your admin set up for you.</p>
      </div>
      {ended && !error && <Notice tone="info">You were signed out at the end of the day. Please sign in again.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="username" required className={inputClass} />
      </Field>
      <Field label="Password" htmlFor="password">
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      <TurnstileField
        ref={turnstileRef}
        onToken={(t) => {
          setBotToken(t);
          if (t) setBotError(null);
        }}
        onWidgetError={setBotError}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <SpinnerIcon size={18} className="motion-safe:animate-spin" /> : null}
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
