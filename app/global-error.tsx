"use client";

import "./globals.css";

/** Last-resort error page if the root layout itself fails. Must render its own <html>. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-background p-6 text-center">
        <div className="max-w-120">
          <h1 className="text-3xl font-bold text-heading">Something went wrong</h1>
          <p className="mt-3 text-muted">Please try again. If the problem continues, call Greenway Visa Center on 037 7 100 170.</p>
          <button type="button" onClick={reset} className="mt-6 h-12 rounded-md bg-primary px-6 font-semibold text-on-primary">
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
