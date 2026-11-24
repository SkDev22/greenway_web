import type { Metadata } from "next";
import Link from "next/link";
// import japanImage from "@/public/images/destinations/japan-mt-fuji.jpg";
import world02 from "@/public/images/destinations/world02.jpg";
import { PageHero } from "@/components/content/page-hero";
import { DestinationsSection } from "@/components/home/destinations-section";
import { ConsultCta } from "@/components/blog/consult-cta";
import { buttonVariants } from "@/components/ui/button";
import { studyDestinations, touristDestinations } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Study and tourist visa destinations",
  description:
    "Study in Japan, South Korea, the UK, Ireland, Austria, Canada or Sweden, or travel to Dubai, Thailand, Malaysia and more, with Greenway Visa Center.",
  alternates: { canonical: "/destinations" },
};

export default function DestinationsPage() {
  return (
    <>
      <PageHero
        id="destinations-h"
        // image={japanImage}
        image={world02}
        imagePosition="center 38%"
        crumbs={[{ label: "Destinations" }]}
        eyebrow={
          <>
            <span className="size-2 rounded-full bg-gold-light" />
            {studyDestinations.length} study · {touristDestinations.length}{" "}
            tourist destinations
          </>
        }
        title="Where would you like to go?"
        lead="Study at a university abroad or plan your next holiday. Compare our destinations, then talk to a consultant about the visa that fits your plans."
      >
        <Link
          href="#study"
          className={cn(
            buttonVariants({ variant: "gold", size: "lg" }),
            "md:px-7",
          )}
        >
          Study destinations
        </Link>
        <Link
          href="#travel"
          className={buttonVariants({ variant: "ghostLight", size: "lg" })}
        >
          Tourist visa destinations
        </Link>
      </PageHero>

      <div className="pt-4 md:pt-0">
        <DestinationsSection
          kind="student"
          id="study"
          className="mb-0 md:mb-0"
        />
        <DestinationsSection
          kind="tourist"
          id="travel"
          className="bg-background"
        />
      </div>

      <div className="container-page pb-14 md:pb-[88px]">
        <ConsultCta />
      </div>
    </>
  );
}
