"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { AlertTriangleIcon } from "@/components/icons";
import { useContact } from "@/components/site/site-data";

/** Shown inside the normal header/footer if a page crashes while rendering. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const contact = useContact();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex flex-col items-center py-16 text-center md:py-24">
      <span aria-hidden="true" className="mb-6 inline-flex size-20 items-center justify-center rounded-3xl bg-error-bg text-error">
        <AlertTriangleIcon size={36} />
      </span>
      <h1 className="font-display text-[clamp(30px,4vw,46px)] leading-[1.1] font-bold text-heading">Something went wrong</h1>
      <p className="mt-4 max-w-140 text-lg text-muted">
        Sorry — this page didn’t load properly. Please try again. If it keeps happening, call us on{" "}
        <a href={contact.phoneHref} className="font-semibold">{contact.phoneDisplay}</a> or message us on WhatsApp.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={reset}>
          Try again
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Back to home
        </Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-muted">Reference: {error.digest}</p>}
    </div>
  );
}
