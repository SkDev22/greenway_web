"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { EASE_OUT } from "@/components/motion/motion";
import { submitEligibility } from "@/app/actions";
import { Brand } from "@/components/site/brand";
import { Button, buttonVariants } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { Honeypot } from "@/components/ui/honeypot";
import { TurnstileField, type TurnstileHandle } from "@/components/ui/turnstile-field";
import { formMessage } from "@/lib/form-messages";
import { ArrowRightIcon, CheckIcon, ChevronLeftIcon, ClockIcon, CloseIcon, PhoneIcon, ShieldCheckIcon, SpinnerIcon, WhatsAppIcon } from "@/components/icons";
import { useContact } from "@/components/site/site-data";
import { cn } from "@/lib/utils";

type Group = { key: string; label: string; options: string[] };
type Question = { step: string; q: string; hint?: string; groups: Group[] };

const QUESTIONS: Question[] = [
  { step: "Your goal", q: "What is your goal?", hint: "Pick the one that fits best — you can talk through the details with a consultant.", groups: [{ key: "goal", label: "Choose one", options: ["Study abroad", "Migrate (PR)", "Visit family", "Travel / tourism"] }] },
  { step: "Destination", q: "Which destination interests you?", groups: [{ key: "dest", label: "Choose one", options: ["Japan", "Australia", "New Zealand", "United Kingdom", "Sweden", "France", "Canada", "Ireland", "Not sure yet"] }] },
  {
    step: "About you",
    q: "Tell us about you",
    groups: [
      { key: "age", label: "Age", options: ["Under 18", "18–24", "25–34", "35+"] },
      { key: "edu", label: "Highest education", options: ["O/L", "A/L", "Diploma", "Degree", "Master’s", "Other"] },
    ],
  },
  { step: "English test", q: "Have you taken an English test?", groups: [{ key: "eng", label: "Choose one", options: ["IELTS — 6.5+", "IELTS — under 6.5", "PTE", "Not yet"] }] },
  { step: "Work experience", q: "How much work experience do you have?", groups: [{ key: "work", label: "Choose one", options: ["None", "Under 2 years", "2–5 years", "5+ years"] }] },
  { step: "Budget", q: "What is your yearly budget for study and living?", hint: "A rough guide is fine.", groups: [{ key: "budget", label: "Choose one", options: [] /* from Admin → Site settings → Eligibility check */ }] },
];

const slideVariants: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d * 32 }),
  center: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: d * -32 }),
};

const STEP_LABELS =[...QUESTIONS.map((q) => q.step), "Your details"];
const TOTAL = STEP_LABELS.length;
const METHODS = ["WhatsApp", "Call", "Email"] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resultFor(answers: Record<string, string>) {
  const goal = answers.goal ?? "Study abroad";
  const dest = answers.dest && answers.dest !== "Not sure yet" ? answers.dest : "your chosen country";
  const map: Record<string, [string, string]> = {
    "Study abroad": [`Student Visa — ${dest}`, "Based on your education and English test, a student pathway looks possible. We’ll suggest courses, intakes and scholarships."],
    "Migrate (PR)": ["Skilled migration / PR pathway", "Your age and work experience suggest a points assessment is worth doing. We’ll check the pathways open to you."],
    "Visit family": [`Visitor Visa — ${dest}`, "We’ll help you prepare invitation, financial and travel documents."],
    "Travel / tourism": [`Tourist Visa — ${dest}`, "We’ll prepare a clear checklist and book your appointment."],
  };
  return map[goal] ?? map["Study abroad"];
}

export function EligibilityFlow({ initialGoal, budgetOptions }: { initialGoal?: string; budgetOptions: string[] }) {
  // Budget options are edited in Admin → Site settings → Eligibility check
  const questions = useMemo(
    () => QUESTIONS.map((q) => (q.step === "Budget" ? { ...q, groups: q.groups.map((g) => ({ ...g, options: budgetOptions })) } : q)),
    [budgetOptions],
  );
  const contact = useContact();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(initialGoal ? { goal: initialGoal } : {});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<(typeof METHODS)[number]>("WhatsApp");
  const [phoneErr, setPhoneErr] = useState(false);
  const [email, setEmail] = useState("");
  const [emailErr, setEmailErr] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [botToken, setBotToken] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const turnstileRef = useRef<TurnstileHandle>(undefined);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // 1 = moving forward, -1 = going back (sets the slide direction)
  const [dir, setDir] = useState(1);

  const isQuestion = step < questions.length;
  const isContact = step === questions.length;
  const isResult = step > questions.length;
  const ready = isQuestion ? questions[step].groups.every((g) => answers[g.key]) : true;
  const progress = isResult ? 100 : (step / TOTAL) * 100;

  // After the old step slides out, move focus to the new question so screen-reader
  // and keyboard users follow along.
  const focusHeading = () => requestAnimationFrame(() => headingRef.current?.focus());

  const next = () => {
    if (!ready || pending) return;
    setDir(1);
    if (isContact) {
      const badPhone = phone.replace(/\D/g, "").length !== 10;
      const badEmail = method === "Email" && !EMAIL_RE.test(email.trim());
      setPhoneErr(badPhone);
      setEmailErr(badEmail);
      if (badPhone || badEmail) return;
      setSubmitError(null);
      startTransition(async () => {
        const res = await submitEligibility({
          name,
          phone,
          email: method === "Email" ? email : undefined,
          method,
          answers,
          turnstileToken: botToken ?? undefined,
          company: honeypot,
        });
        if (res.ok) setStep((s) => s + 1);
        else {
          setSubmitError(formMessage(res.code));
          // A bot-check token works once; get a fresh one for the retry
          setBotToken(null);
          turnstileRef.current?.reset();
        }
      });
      return;
    }
    setStep((s) => s + 1);
  };

  const back = () => {
    setDir(-1);
    setStep((s) => Math.max(0, s - 1));
  };

  const restart = () => {
    setDir(-1);
    setStep(0);
    setAnswers({});
    setName("");
    setPhone("");
    setPhoneErr(false);
    setEmail("");
    setEmailErr(false);
  };

  const [resultTitle, resultText] = resultFor(answers);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background">
      {/* Top bar */}
      <header className="border-b border-border bg-background">
        <div className="container-page flex h-16 items-center justify-between">
          <Brand />
          <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-heading no-underline hover:bg-mint hover:text-heading">
            <CloseIcon size={18} />
            <span className="hidden sm:inline">Exit</span>
            <span className="sr-only sm:hidden">Close and return home</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col sm:px-4 md:grid md:px-6 md:grid-cols-[300px_minmax(0,1fr)] md:items-start md:gap-8 md:py-10 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-10">
        {/* Left: overview + step list (tablet/desktop) */}
        <aside aria-label="Your progress" className="relative hidden overflow-hidden rounded-3xl bg-deep p-8 text-white md:sticky md:top-10 md:block">
          <div aria-hidden="true" className="absolute -top-20 -right-20 size-56 rounded-full border border-white/10" />
          <span className="inline-flex items-center gap-2 rounded-full bg-gold-light/15 px-3 py-1 text-xs font-semibold text-gold-light">
            <ClockIcon size={14} />
            Free · about 2 minutes
          </span>
          <h1 className="mt-4 font-display text-[30px] leading-[1.1] font-bold">Check your visa eligibility</h1>
          <p className="mt-3 text-sm leading-relaxed text-on-deep-muted">
            Seven quick questions. No documents needed. A consultant follows up with your options.
          </p>

          <ol className="mt-7 flex flex-col">
            {STEP_LABELS.map((label, i) => {
              const done = isResult || i < step;
              const current = !isResult && i === step;
              return (
                <li key={label} aria-current={current ? "step" : undefined} className="relative flex items-center gap-3 pb-4 last:pb-0">
                  {i < STEP_LABELS.length - 1 && (
                    <span aria-hidden="true" className={cn("absolute top-7 bottom-0 left-[13px] w-0.5", done ? "bg-gold-light/60" : "bg-white/12")} />
                  )}
                  <span
                    className={cn(
                      "relative inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      done && "bg-gold-light text-deep",
                      current && "bg-white text-deep ring-4 ring-gold-light/40",
                      !done && !current && "border border-white/25 text-white/60",
                    )}
                  >
                    {done ? <CheckIcon size={14} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={cn("text-sm", current ? "font-semibold text-white" : done ? "text-on-deep-muted" : "text-white/60")}>{label}</span>
                </li>
              );
            })}
          </ol>

          <div className="mt-8 flex flex-col gap-2.5 border-t border-white/12 pt-6 text-sm text-on-deep-muted">
            <span className="flex items-center gap-2.5"><ShieldCheckIcon size={18} className="text-gold-light" />Your details stay private</span>
            <a href={contact.phoneHref} className="flex items-center gap-2.5 text-on-deep-muted no-underline hover:text-white">
              <PhoneIcon size={18} className="text-gold-light" />
              Prefer to talk? {contact.phoneDisplay}
            </a>
          </div>
        </aside>

        {/* Right: the question card */}
        <section
          aria-labelledby="elig-q"
          className="flex flex-1 flex-col bg-surface md:flex-none md:overflow-hidden md:rounded-3xl md:border md:border-border md:shadow-card"
        >
          <h1 className="sr-only md:hidden">Free eligibility check</h1>
          {/* Progress */}
          <div className="px-5 pt-5 sm:px-8 sm:pt-7">
            <div className="mb-2.5 flex items-center justify-between text-[13px]">
              <span className="font-semibold text-primary">{isResult ? "Complete" : STEP_LABELS[step]}</span>
              <span className="text-muted" aria-live="polite">{isResult ? "All steps done" : `Step ${step + 1} of ${TOTAL}`}</span>
            </div>
            <div role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} className="h-2 overflow-hidden rounded-full bg-border">
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={false}
                animate={{ width: `${Math.max(progress, 4)}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
          </div>

          {/* Content — each step slides in from the direction of travel */}
          <AnimatePresence mode="wait" initial={false} custom={dir} onExitComplete={focusHeading}>
          <motion.div
            key={step}
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="flex flex-1 flex-col gap-6 px-5 pt-7 pb-8 sm:px-8 sm:pt-8"
          >
            {isQuestion && (
              <>
                <div>
                  <h2 id="elig-q" ref={headingRef} tabIndex={-1} className="font-display text-[28px] leading-[1.1] font-bold text-heading outline-none sm:text-[34px]">
                    {questions[step].q}
                  </h2>
                  {questions[step].hint && <p className="mt-2 text-[15px] text-muted">{questions[step].hint}</p>}
                </div>
                {questions[step].groups.map((g) => (
                  <fieldset key={g.key} className="m-0 min-w-0 border-0 p-0">
                    <legend className="mb-3 p-0 text-sm font-semibold text-muted">{g.label}</legend>
                    <div className={cn("grid grid-cols-1 gap-3 min-[400px]:grid-cols-2", g.options.length > 6 && "lg:grid-cols-3")}>
                      {g.options.map((o) => (
                        <OptionCard
                          key={o}
                          name={g.key}
                          label={o}
                          checked={answers[g.key] === o}
                          onSelect={() => setAnswers((a) => ({ ...a, [g.key]: o }))}
                        />
                      ))}
                    </div>
                  </fieldset>
                ))}
              </>
            )}

            {isContact && (
              <>
                <div>
                  <h2 id="elig-q" ref={headingRef} tabIndex={-1} className="font-display text-[28px] leading-[1.1] font-bold text-heading outline-none sm:text-[34px]">
                    Where should we send your result?
                  </h2>
                  <p className="mt-2 text-[15px] text-muted">A consultant will contact you within 1 working day.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="el-n" className="text-sm font-semibold">Full name</label>
                    <input id="el-n" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Nimali Perera" className={inputClass} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="el-p" className="text-sm font-semibold">Mobile / WhatsApp number</label>
                    <input
                      id="el-p"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (phoneErr) setPhoneErr(false);
                      }}
                      onKeyDown={(e) => e.key === "Enter" && next()}
                      placeholder="077 123 4567"
                      aria-invalid={phoneErr || undefined}
                      aria-describedby={phoneErr ? "el-pe" : undefined}
                      className={inputClass}
                    />
                    {phoneErr && (
                      <span id="el-pe" role="alert" className="text-[13px] text-error">
                        Enter a 10-digit number, e.g. 077 123 4567
                      </span>
                    )}
                  </div>
                </div>
                <fieldset className="m-0 border-0 p-0">
                  <legend className="mb-3 p-0 text-sm font-semibold">Contact me by</legend>
                  <div className="grid grid-cols-3 gap-3">
                    {METHODS.map((m) => (
                      <OptionCard key={m} name="method" label={m} checked={method === m} onSelect={() => setMethod(m)} compact />
                    ))}
                  </div>
                </fieldset>
                {/* Email is only needed (and required) when the visitor picks "Email" */}
                <AnimatePresence initial={false}>
                  {method === "Email" && (
                    <motion.div
                      key="email"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: EASE_OUT }}
                      className="-m-1 overflow-hidden p-1"
                    >
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="el-e" className="text-sm font-semibold">Email address</label>
                        <input
                          id="el-e"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (emailErr) setEmailErr(false);
                          }}
                          onKeyDown={(e) => e.key === "Enter" && next()}
                          placeholder="you@example.com"
                          aria-invalid={emailErr || undefined}
                          aria-describedby={emailErr ? "el-ee" : undefined}
                          className={inputClass}
                        />
                        {emailErr && (
                          <span id="el-ee" role="alert" className="text-[13px] text-error">
                            Enter a valid email, e.g. you@example.com
                          </span>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <p className="text-[13px] leading-normal text-muted">
                  By sending, you agree that we can contact you about this enquiry. We use your details only for that.{" "}
                  <a href="/privacy" target="_blank">Privacy Policy</a>
                </p>
                <div className="relative">
                  <Honeypot value={honeypot} onChange={setHoneypot} />
                  <TurnstileField ref={turnstileRef} onToken={setBotToken} />
                </div>
                {submitError && (
                  <p role="alert" className="rounded-[14px] border border-error-border bg-error-bg px-4 py-3 text-sm text-error-foreground">
                    {submitError} Need us sooner? WhatsApp {contact.whatsappDisplay}.
                  </p>
                )}
              </>
            )}

            {isResult && (
              <div className="flex flex-col items-start gap-5">
                <span className="inline-flex size-16 items-center justify-center rounded-[20px] bg-mint text-primary">
                  <CheckIcon size={32} />
                </span>
                <h2 id="elig-q" ref={headingRef} tabIndex={-1} className="font-display text-[28px] leading-[1.1] font-bold text-heading outline-none sm:text-[34px]">
                  Good news — you may be eligible for:
                </h2>
                <div className="flex w-full flex-col gap-2 rounded-[18px] border border-primary/30 bg-mint/50 p-5">
                  <strong className="font-display text-[22px] text-heading">{resultTitle}</strong>
                  <span className="text-[15px] leading-normal text-muted">{resultText}</span>
                </div>
                <p className="text-[15px] leading-normal text-muted-strong">
                  A consultant will contact you within 1 working day. This is a guide, not a visa decision.
                </p>
              </div>
            )}
          </motion.div>
          </AnimatePresence>

          {/* Actions — pinned to the bottom on mobile */}
          <div className="sticky bottom-0 border-t border-border bg-surface/95 px-5 py-4 backdrop-blur sm:px-8 md:static md:bg-background-alt/60">
            {isResult ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <a href={contact.whatsappHref} className={cn(buttonVariants({ variant: "whatsapp", size: "lg" }), "w-full sm:w-auto")}>
                  <WhatsAppIcon size={20} />
                  Chat on WhatsApp
                </a>
                <Link href="/#book" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}>
                  Book a free consultation
                </Link>
                <button type="button" onClick={restart} className="h-11 text-sm font-semibold text-primary underline sm:ml-auto">
                  Start again
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {step > 0 && (
                  <Button variant="outline" size="lg" onClick={back} className="px-4 sm:px-5" aria-label="Back to previous step">
                    <ChevronLeftIcon size={20} />
                    <span className="hidden sm:inline">Back</span>
                  </Button>
                )}
                <span className="hidden flex-1 text-sm text-muted sm:block">
                  {!ready && isQuestion ? "Select an option to continue" : ""}
                </span>
                <Button size="lg" onClick={next} disabled={!ready || pending} className="flex-1 sm:flex-none sm:px-8">
                  {pending && <SpinnerIcon size={18} className="motion-safe:animate-spin" />}
                  {isContact ? (pending ? "Sending…" : "See my result") : "Continue"}
                  {!pending && <ArrowRightIcon size={18} />}
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/** Selectable card backed by a real radio input (arrow keys move within the group). */
function OptionCard({
  name,
  label,
  checked,
  onSelect,
  compact = false,
}: {
  name: string;
  label: string;
  checked: boolean;
  onSelect: () => void;
  compact?: boolean;
}) {
  return (
    <label
      className={cn(
        "group flex cursor-pointer items-center gap-3 rounded-[14px] border bg-surface px-4 text-[15px] font-semibold text-heading transition-colors",
        compact ? "min-h-12 justify-center px-2 text-sm" : "min-h-[60px]",
        checked ? "border-2 border-primary bg-mint" : "border-border-strong hover:border-primary/60 hover:bg-mint/40",
        "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold",
      )}
    >
      <input type="radio" name={name} value={label} checked={checked} onChange={onSelect} className="sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          checked ? "border-primary bg-primary text-white" : "border-border-strong bg-white",
          compact && "size-4",
        )}
      >
        {checked && <CheckIcon size={compact ? 10 : 12} strokeWidth={3.5} />}
      </span>
      <span>{label}</span>
    </label>
  );
}
