import type { Metadata } from "next";
import Link from "next/link";
import japanImage from "@/public/images/destinations/japan-mt-fuji.png";
import { PageHero } from "@/components/content/page-hero";
import { DestinationsSection } from "@/components/home/destinations-section";
import { ConsultCta } from "@/components/blog/consult-cta";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Study destinations",
  description: "Study in Japan, Australia, New Zealand, the UK, Sweden, France, Canada or Ireland with guidance from Greenway Visa Center.",
  alternates: { canonical: "/destinations" },
};

export default function DestinationsPage() {
  return (
    <>
      <PageHero
        id="destinations-h"
        image={japanImage}
        imagePosition="center 38%"
        crumbs={[{ label: "Destinations" }]}
        eyebrow={<><span className="size-2 rounded-full bg-gold-light" />8 study destinations</>}
        title="Where would you like to study?"
        lead="Compare our study destinations, then talk to a consultant about the courses, costs and visas that fit your plans."
      >
        <Link href="/eligibility?goal=study" className={cn(buttonVariants({ variant: "gold", size: "lg" }), "md:px-7")}>
          Check Your Eligibility
        </Link>
        <Link href="/contact" className={buttonVariants({ variant: "ghostLight", size: "lg" })}>
          Talk to a consultant
        </Link>
      </PageHero>

      <div className="pt-4 md:pt-0">
        <DestinationsSection />
      </div>

      <div className="container-page pb-14 md:pb-[88px]">
        <ConsultCta />
      </div>
    </>
  );
}
