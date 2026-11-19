"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type NewsletterState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Honeypot } from "@/components/ui/honeypot";
import { formMessage } from "@/lib/form-messages";

const initial: NewsletterState = { status: "idle" };

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, initial);

  return (
    <form action={action} aria-labelledby="nl-h" className="relative flex flex-col gap-2.5" noValidate>
      <Honeypot />
      <h2 id="nl-h" className="mb-1 text-sm font-semibold tracking-[.08em] text-white uppercase">
        Visa updates by email
      </h2>
      <label htmlFor="nl" className="text-sm">Email address</label>
      <div className="flex gap-2">
        <input
          id="nl"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={state.status === "error" ? state.email : ""}
          aria-invalid={state.status === "error" || undefined}
          aria-describedby="nl-status"
          className="h-12 min-w-0 flex-1 rounded-md border border-white/25 bg-white/6 px-3.5 text-[15px] text-white placeholder:text-[#A9BDB2] aria-invalid:border-[#FDA29B]"
        />
        <Button type="submit" variant="gold" size="md" disabled={pending}>
          {pending ? "…" : "Subscribe"}
        </Button>
      </div>
      <p id="nl-status" role="status" aria-live="polite" className="min-h-5 text-[13px] text-gold-light">
        {state.status === "error" && formMessage(state.code)}
        {state.status === "success" && "Almost done: check your inbox and press the button in our email to confirm."}
      </p>
    </form>
  );
}
