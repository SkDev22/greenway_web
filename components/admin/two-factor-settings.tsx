"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "react-qr-code";
import { recordTwoFactorChange } from "@/app/admin/(console)/account/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { CheckIcon, CopyIcon, ShieldCheckIcon } from "@/components/icons";
import { Notice } from "@/components/admin/ui";
import { authClient } from "@/lib/auth-client";

type Step =
  | { kind: "idle" }
  | { kind: "password"; purpose: "enable" | "disable" | "codes" }
  | { kind: "scan"; uri: string; secret: string; codes: string[] }
  | { kind: "codes"; codes: string[] };

export function TwoFactorSettings({ enabled, required, blockedByPassword }: { enabled: boolean; required: boolean; blockedByPassword: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (blockedByPassword) {
    return <p className="text-sm text-muted">Set your own password first; then you can turn this on.</p>;
  }

  async function onPassword(e: React.FormEvent<HTMLFormElement>, purpose: "enable" | "disable" | "codes") {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    setPending(true);
    setError(null);
    if (purpose === "enable") {
      const { data, error } = await authClient.twoFactor.enable({ password });
      setPending(false);
      if (error || !data) return setError("Your password is incorrect.");
      if (!("totpURI" in data)) return setError("Authenticator setup isn't available. Please contact the developer.");
      const secret = new URL(data.totpURI).searchParams.get("secret") ?? "";
      setStep({ kind: "scan", uri: data.totpURI, secret, codes: data.backupCodes });
    } else if (purpose === "disable") {
      const { error } = await authClient.twoFactor.disable({ password });
      setPending(false);
      if (error) return setError("Your password is incorrect.");
      await recordTwoFactorChange("disabled");
      setStep({ kind: "idle" });
      router.refresh();
    } else {
      const { data, error } = await authClient.twoFactor.generateBackupCodes({ password });
      setPending(false);
      if (error || !data) return setError("Your password is incorrect.");
      await recordTwoFactorChange("backup_codes");
      setStep({ kind: "codes", codes: data.backupCodes });
    }
  }

  async function onVerify(e: React.FormEvent<HTMLFormElement>, codes: string[]) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s/g, "");
    setPending(true);
    setError(null);
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    setPending(false);
    if (error) return setError("That code isn't valid. Check the time on your phone is set automatically, then try the newest code.");
    await recordTwoFactorChange("enabled");
    setStep({ kind: "codes", codes });
  }

  const passwordForm = (purpose: "enable" | "disable" | "codes", cta: string) => (
    <form onSubmit={(e) => onPassword(e, purpose)} className="flex flex-col gap-3" noValidate>
      <Field label="Confirm your password" htmlFor="tf-pw">
        <input id="tf-pw" name="password" type="password" autoComplete="current-password" autoFocus className={inputClass} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>{pending ? "Checking…" : cta}</Button>
        <Button type="button" variant="outline" onClick={() => { setStep({ kind: "idle" }); setError(null); }}>Cancel</Button>
      </div>
    </form>
  );

  return (
    <div className="flex flex-col gap-4">
      {error && <Notice tone="error">{error}</Notice>}

      {step.kind === "idle" && (
        enabled ? (
          <>
            <p className="flex items-center gap-2 text-sm font-semibold text-mint-foreground">
              <ShieldCheckIcon size={20} className="text-primary" /> Two-factor authentication is on.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setStep({ kind: "password", purpose: "codes" })}>New backup codes</Button>
              {!required && <Button variant="outline" size="sm" onClick={() => setStep({ kind: "password", purpose: "disable" })}>Turn off</Button>}
            </div>
            {required && <p className="text-[13px] text-muted">Required for your role, so it can't be turned off. Lost your phone? Use a backup code to sign in, then set it up again.</p>}
          </>
        ) : (
          <>
            <p className="text-sm text-muted">{required ? "Required for your role." : "Recommended: it protects enquiries and personal data if your password leaks."}</p>
            <Button className="self-start" onClick={() => setStep({ kind: "password", purpose: "enable" })}>Set up two-factor</Button>
          </>
        )
      )}

      {step.kind === "password" && passwordForm(step.purpose, step.purpose === "enable" ? "Continue" : step.purpose === "disable" ? "Turn off" : "Generate codes")}

      {step.kind === "scan" && (
        <form onSubmit={(e) => onVerify(e, step.codes)} className="flex flex-col gap-4" noValidate>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>Open your authenticator app and add an account.</li>
            <li>Scan this QR code (or type the key below).</li>
            <li>Enter the 6-digit code the app shows.</li>
          </ol>
          <div className="flex flex-wrap items-center gap-5">
            <div className="rounded-xl border border-[#E6E2D8] bg-white p-3">
              <QRCode value={step.uri} size={168} aria-label="QR code for your authenticator app" />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <span className="text-muted">Can&apos;t scan? Enter this key:</span>
              <code className="mt-1 block font-mono text-[15px] break-all text-heading select-all">{step.secret.match(/.{1,4}/g)?.join(" ")}</code>
            </div>
          </div>
          <Field label="6-digit code" htmlFor="tf-code">
            <input id="tf-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus placeholder="123 456" className={`${inputClass} max-w-[220px] font-mono text-lg tracking-[.25em]`} />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>{pending ? "Checking…" : "Turn on"}</Button>
            <Button type="button" variant="outline" onClick={() => setStep({ kind: "idle" })}>Cancel</Button>
          </div>
        </form>
      )}

      {step.kind === "codes" && <BackupCodes codes={step.codes} onDone={() => { setStep({ kind: "idle" }); router.refresh(); }} />}
    </div>
  );
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(codes.join("\n"));
    setCopied(true);
  };
  return (
    <div className="flex flex-col gap-3.5">
      <Notice tone="warning">
        <strong className="block">Save these backup codes now. They won&apos;t be shown again.</strong>
        If you lose your phone, each code lets you sign in once. Keep them in a password manager or print them.
      </Notice>
      <ul className="grid grid-cols-2 gap-2 rounded-xl bg-[#F6F5F1] p-4 font-mono text-[15px] text-heading">
        {codes.map((c) => <li key={c}>{c}</li>)}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
          {copied ? "Copied" : "Copy codes"}
        </Button>
      </div>
      <label className="flex items-center gap-2.5 text-sm">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="size-5 accent-primary" />
        I&apos;ve saved my backup codes somewhere safe
      </label>
      <Button type="button" className="self-start" disabled={!saved} onClick={onDone}>Done</Button>
    </div>
  );
}
