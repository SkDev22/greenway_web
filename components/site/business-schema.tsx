import { SITE_URL, contact } from "@/lib/site";

/**
 * schema.org structured data so Google can show the office (address, hours, phone, map)
 * in local search results. Rendered on the home page.
 */
export function BusinessSchema() {
  const data = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${SITE_URL}/#organization`,
    name: contact.name,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    image: `${SITE_URL}/opengraph-image`,
    description: "Visa and study-abroad consultancy in Kurunegala: student, guardian, schooling, visitor and PR visa guidance, IELTS preparation and free consultations.",
    telephone: "+94 37 710 0170",
    email: contact.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "No. 67 Colombo Road",
      addressLocality: "Kurunegala",
      addressRegion: "North Western Province",
      addressCountry: "LK",
    },
    // Approximate — taken from the Google Maps embed
    geo: { "@type": "GeoCoordinates", latitude: 7.48497, longitude: 80.36136 },
    hasMap: contact.mapsHref,
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "08:00",
        closes: "17:00",
      },
    ],
    parentOrganization: { "@type": "Organization", name: "Greenway Group" },
    areaServed: "LK",
    sameAs: [contact.facebookHref, contact.instagramHref, contact.tiktokHref].filter((u) => u.startsWith("http")),
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
