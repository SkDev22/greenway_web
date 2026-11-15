import type { Metadata } from "next";
import Link from "next/link";
import { BuildingIcon, CalendarIcon, GlobeIcon, InboxIcon, PenIcon } from "@/components/icons";
import { sampleInquiries } from "@/lib/sample-inquiries";

export const metadata: Metadata = {
  title: "Staff console",
  robots: { index: false, follow: false },
};

// TODO: protect /admin with authentication (e.g. Auth.js or your identity provider) before going live.
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const newCount = sampleInquiries.filter((i) => i.status === "New").length;
  const nav = [
    { label: "Inquiries", href: "/admin/inquiries", Icon: InboxIcon, current: true, count: newCount },
    { label: "Appointments", href: "#", Icon: CalendarIcon },
    { label: "IELTS batches", href: "#", Icon: BuildingIcon },
    { label: "Blog posts", href: "#", Icon: PenIcon },
  ];

  return (
    <div className="flex min-h-dvh flex-wrap bg-[#F6F5F1] text-ink dark:bg-background dark:text-foreground">
      <aside aria-label="Admin navigation" className="flex min-h-0 w-full flex-col gap-1.5 bg-deep px-3.5 py-5 text-on-deep-muted md:min-h-dvh md:max-w-[260px] md:flex-[1_1_240px]">
        <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-[18px]">
          <span className="inline-flex size-9 items-center justify-center rounded-[10px] bg-gold-light text-deep">
            <GlobeIcon size={20} strokeWidth={2} />
          </span>
          <span className="flex flex-col leading-[1.1]">
            <strong className="font-display text-base text-white">Greenway</strong>
            <span className="text-xs">Staff console</span>
          </span>
        </div>
        <nav aria-label="Console" className="flex flex-col gap-1.5">
          {nav.map(({ label, href, Icon, current, count }) => (
            <Link
              key={label}
              href={href}
              aria-current={current ? "page" : undefined}
              className="flex min-h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm text-on-deep-muted no-underline hover:text-white aria-[current=page]:bg-white/10 aria-[current=page]:font-semibold aria-[current=page]:text-white"
            >
              <Icon size={18} />
              {label}
              {count ? <span className="ml-auto rounded-full bg-gold-light px-2 py-px text-xs font-bold text-deep">{count}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden items-center gap-2.5 border-t border-white/10 px-2 py-3 md:flex">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#17804A] text-[13px] font-bold text-white">ST</span>
          <span className="text-[13px] leading-[1.3]">
            <strong className="block text-white">Staff member</strong>
            Consultant
          </span>
        </div>
      </aside>
      <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-5 px-4 py-7 md:px-8">{children}</main>
    </div>
  );
}
