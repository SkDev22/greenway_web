"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { confirmSubscription, unsubscribeSubscription } from "@/app/(site)/newsletter/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { CheckIcon, MailIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

type Outcome = "confirmed" | "already" | "expired" | "invalid" | "unsubscribed";

const MESSAGES: Record<Outcome, { title: string; text: string; ok: boolean }> = {
  confirmed: { title: "You're subscribed", text: "Thank you. We'll send intake dates, IELTS batches, scholarship news and visa rule changes. Every email has an unsubscribe link.", ok: true },
  already: { title: "You're already subscribed", text: "Nothing more to do. Every email we send has an unsubscribe link.", ok: true },
  expired: { title: "That link has expired", text: "Confirmation links work for 7 days. Sign up again from the bottom of any page and we'll send a new one.", ok: false },
  invalid: { title: "That link isn't valid", text: "It may have been used already or copied incompletely. You can sign up again from the bottom of any page.", ok: false },
  unsubscribed: { title: "You've been unsubscribed", text: "You won't receive any more visa update emails from us. Changed your mind? Sign up again at the bottom of any page.", ok: true },
};

/** One-button page for the links in newsletter emails (confirm or unsubscribe). */
export function NewsletterLinkPage({ mode, token }: { mode: "confirm" | "unsubscribe"; token: string }) {
  const [outcome, setOutcome] = useState<Outcome | null>(token ? null : "invalid");
  const [pending, start] = useTransition();

  const run = () =>
    start(async () => {
      setOutcome(mode === "confirm" ? await confirmSubscription(token) : await unsubscribeSubscription(token));
    });

  const message = outcome ? MESSAGES[outcome] : null;

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
      <div className="flex w-full max-w-[520px] flex-col items-center gap-4 rounded-3xl border border-border bg-surface p-8 text-center shadow-card">
        <span className={cn("inline-flex size-16 items-center justify-center rounded-[20px]", message && !message.ok ? "bg-cream text-gold-text" : "bg-mint text-primary")}>
          {message?.ok ? <CheckIcon size={30} /> : <MailIcon size={30} />}
        </span>
        {message ? (
          <>
            <h1 role="status" className="font-display text-[28px] leading-tight text-heading">{message.title}</h1>
            <p className="text-[15px] leading-relaxed text-muted">{message.text}</p>
            <Link href="/" className={buttonVariants({ variant: "outline", size: "md" })}>Back to the website</Link>
          </>
        ) : mode === "confirm" ? (
          <>
            <h1 className="font-display text-[28px] leading-tight text-heading">Confirm your subscription</h1>
            <p className="text-[15px] leading-relaxed text-muted">Press the button to start receiving visa updates from Greenway Visa Center.</p>
            <Button size="lg" onClick={run} disabled={pending}>{pending ? "Confirming…" : "Yes, subscribe me"}</Button>
          </>
        ) : (
          <>
            <h1 className="font-display text-[28px] leading-tight text-heading">Unsubscribe from visa updates?</h1>
            <p className="text-[15px] leading-relaxed text-muted">You'll stop receiving our newsletter emails. Enquiries you've sent us aren't affected.</p>
            <Button size="lg" variant="outline" onClick={run} disabled={pending}>{pending ? "Unsubscribing…" : "Unsubscribe"}</Button>
          </>
        )}
      </div>
    </div>
  );
}
