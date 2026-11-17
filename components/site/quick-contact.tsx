import Link from "next/link";
import { PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { getContact } from "@/lib/settings";

/** Floating WhatsApp button (desktop) + sticky Call / WhatsApp / Book bar (mobile). */
export async function QuickContact() {
  const contact = await getContact();
  return (
    <>
      <div className="fixed right-6 bottom-6 z-30 hidden items-center gap-2.5 md:flex">
        <span id="wa-tip" role="tooltip" className="rounded-[10px] bg-ink px-3 py-2 text-[13px] text-white">
          Chat with a consultant
        </span>
        <a
          href={contact.whatsappHref}
          aria-label="WhatsApp us"
          aria-describedby="wa-tip"
          className="inline-flex size-[60px] items-center justify-center rounded-full bg-whatsapp text-white shadow-[0_14px_30px_-10px_rgb(11_59_44/0.6)] transition-transform hover:text-white motion-safe:hover:-translate-y-px"
        >
          <WhatsAppIcon size={28} strokeWidth={1.8} />
        </a>
      </div>

      <nav
        aria-label="Quick contact"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 gap-2 border-t border-border bg-surface px-3 pt-2 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-16px_rgb(11_59_44/0.35)] md:hidden"
      >
        <a href={contact.phoneHref} className="flex h-[52px] items-center justify-center gap-1.5 rounded-md border border-border-strong text-sm font-semibold text-heading no-underline">
          <PhoneIcon size={18} />
          Call
        </a>
        <a href={contact.whatsappHref} className="flex h-[52px] items-center justify-center gap-1.5 rounded-md bg-whatsapp text-sm font-semibold text-white no-underline hover:text-white">
          <WhatsAppIcon size={18} />
          WhatsApp
        </a>
        <Link href="/#book" className="flex h-[52px] items-center justify-center rounded-md bg-gold text-sm font-bold text-deep no-underline hover:text-deep">
          Book
        </Link>
      </nav>
    </>
  );
}
