import type { Metadata } from "next";
import Link from "next/link";
import officeImage from "@/public/images/hero-office.png";
import { PageHero } from "@/components/content/page-hero";
import { ServiceCard } from "@/components/content/service-card";
import { SectionHeading } from "@/components/home/section-heading";
import { ConsultCta } from "@/components/blog/consult-cta";
import { Stagger, StaggerItem } from "@/components/motion/motion";
import { buttonVariants } from "@/components/ui/button";
import { servicesByGroup } from "@/lib/services";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Visa services",
  description: "Student, tourist and visitor visa guidance, IELTS preparation and support services from Greenway Visa Center in Kurunegala.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <PageHero
        id="services-h"
        image={officeImage}
        imageAlt="Greenway Visa Center consultants at work in the Kurunegala office"
        crumbs={[{ label: "Services" }]}
        eyebrow={<><span className="size-2 rounded-full bg-gold-light" />Visa services</>}
        title="Everything you need for your journey abroad"
        lead="Student, tourist and visitor visas, IELTS preparation and practical support — from your first free consultation to settling in after you arrive."
      >
        <Link href="/contact" className={cn(buttonVariants({ variant: "gold", size: "lg" }), "md:px-7")}>
          Book Free Consultation
        </Link>
        <Link href="/eligibility" className={buttonVariants({ variant: "ghostLight", size: "lg" })}>
          Check Your Eligibility
        </Link>
      </PageHero>

      <div className="container-page flex flex-col gap-14 py-14 md:gap-[72px] md:py-[88px]">
        {/* Desktop: the three groups side by side, each with its cards stacked (groups have only 1–2
            services, so a full-width row per group left most of the screen empty) */}
        <div className="grid grid-cols-1 gap-14 md:gap-[72px] lg:grid-cols-3 lg:gap-6">
          {servicesByGroup()
            .filter((g) => g.items.length)
            .map((g) => (
              <section key={g.group} id={g.group} aria-labelledby={`${g.group}-h`} className="scroll-mt-28">
                <SectionHeading id={`${g.group}-h`} title={g.label} className="mb-6 md:mb-8 lg:mb-6" />
                <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:gap-5">
                  {g.items.map((s) => (
                    <StaggerItem key={s.slug}>
                      <ServiceCard service={s} />
                    </StaggerItem>
                  ))}
                </Stagger>
              </section>
            ))}
        </div>
        <ConsultCta />
      </div>
    </>
  );
}
