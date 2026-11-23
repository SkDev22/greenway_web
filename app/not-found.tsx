import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRightIcon, PLANE_PATH } from "@/components/icons";
import { getContact } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

const suggestions = [
  { label: "Visa services", href: "/services" },
  { label: "Study destinations", href: "/destinations" },
  { label: "Free eligibility check", href: "/eligibility" },
  { label: "Blog & visa updates", href: "/blog" },
  { label: "Contact us", href: "/contact" },
];

/** Shown for any unknown URL (and when a page calls notFound()). */
export default async function NotFound() {
  const contact = await getContact();
  return (
    <>
      <Header />
      <main id="main" className="container-page flex overflow-x-clip flex-col items-center py-16 text-center md:py-24">
        <span aria-hidden="true" className="relative mb-8 inline-flex size-24 items-center justify-center rounded-[28px] bg-deep">
          <svg viewBox="0 0 24 24" width="44" height="44" className="rotate-45 text-gold-light" fill="currentColor">
            <path d={PLANE_PATH} />
          </svg>
        </span>
        <p className="mb-2 text-[13px] font-semibold tracking-[.08em] text-primary uppercase">Error 404</p>
        <h1 className="max-w-160 font-display text-[clamp(32px,4.5vw,52px)] leading-[1.08] font-bold text-heading">
          This page took a different flight
        </h1>
        <p className="mt-4 max-w-140 text-lg text-muted">
          The page you’re looking for doesn’t exist or has moved. Try one of these instead, or call us on{" "}
          <a href={contact.phoneHref} className="font-semibold">{contact.phoneDisplay}</a>.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonVariants({ variant: "primary", size: "lg" })}>
            Back to home
          </Link>
          <Link href="/contact" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Contact us
          </Link>
        </div>
        <nav aria-label="Popular pages" className="mt-12 w-full max-w-180">
          {/* Flex rather than grid so an incomplete last row is centred under the centred page content */}
          <ul className="flex flex-wrap justify-center gap-3">
            {suggestions.map((s) => (
              <li key={s.href} className="w-full sm:w-[calc(50%-6px)] lg:w-[calc(33.333%-8px)]">
                <Link
                  href={s.href}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-[14px] border border-border bg-surface px-4 font-semibold text-heading no-underline hover:border-primary hover:text-heading"
                >
                  {s.label}
                  <ArrowRightIcon size={18} className="text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
      <Footer />
    </>
  );
}
