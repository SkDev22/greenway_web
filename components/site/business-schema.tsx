import { SITE_URL } from "@/lib/site";
import { getSettings, getUpcomingClosures } from "@/lib/settings";
import { deriveContact, openingHoursSpecification } from "@/lib/settings/schema";

/**
 * schema.org structured data so Google can show the office (address, hours, phone, map)
 * in local search results. Rendered on the home page.
 */
export async function BusinessSchema() {
  const settings = await getSettings();
  const contact = deriveContact(settings);
  const closures = await getUpcomingClosures();
  const data = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${SITE_URL}/#organization`,
    name: contact.name,
    url: SITE_URL,
    // The full square logo (emblem + name), as Google shows it in search results
    logo: `${SITE_URL}/images/Logos/Logo_02.png`,
    image: `${SITE_URL}/opengraph-image`,
    description: "Visa and study-abroad consultancy in Kurunegala: student, tourist and visitor visa guidance, IELTS preparation and free consultations.",
    telephone: contact.phoneE164,
    email: contact.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: contact.address.replace(/,\s*Kurunegala$/i, ""),
      addressLocality: "Kurunegala",
      addressRegion: "North Western Province",
      addressCountry: "LK",
    },
    // Approximate — taken from the Google Maps embed
    geo: { "@type": "GeoCoordinates", latitude: 7.48497, longitude: 80.36136 },
    hasMap: contact.mapsHref,
    openingHoursSpecification: openingHoursSpecification(settings.hours),
    // Closures (Poya days, holidays): tells Google the office is closed on those dates
    ...(closures.length > 0 && {
      specialOpeningHoursSpecification: closures.map((c) => ({
        "@type": "OpeningHoursSpecification",
        validFrom: c.startsOn,
        validThrough: c.endsOn,
        opens: "00:00",
        closes: "00:00",
      })),
    }),
    parentOrganization: { "@type": "Organization", name: "Greenway Group" },
    areaServed: "LK",
    sameAs: [contact.facebookHref, contact.instagramHref, contact.tiktokHref].filter((u) => u.startsWith("http")),
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
