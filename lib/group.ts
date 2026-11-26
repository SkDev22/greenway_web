import type { StaticImageData } from "next/image";
import agenciesLogo from "@/public/images/companies/Greenway Agencies.jpg";
import landsLogo from "@/public/images/companies/Greenway Lands.jpg";
import uniqueLogo from "@/public/images/companies/Unique International Collage.jpg";
import technicalLogo from "@/public/images/companies/Greenway Technical Collage.jpg";
import visaLogo from "@/public/images/companies/Greenway Visa Center.jpg";

/*
 * Greenway Group page (/group). Content from the companies' own websites and pages, checked on 25 Nov 2026:
 *   greenway.lk (About, Services, Israel page) · greenwaylands.com (About Us, Lands, Residencies)
 *   Facebook pages couldn't be read automatically; the two colleges' details are from public listings and
 *   their logos. Manasa Sangarawa has no public description yet.
 * Only facts a source states are used. To change the wording, edit here; the page has no other copy.
 */

export type GroupCompany = {
  slug: string;
  name: string;
  /** What it is, in a few words (shown under the name) */
  kind: string;
  /** "Since 1986", "Est. 2024" etc. Leave out when the year isn't confirmed */
  since?: string;
  logo?: StaticImageData;
  /** Logos with their own coloured background fill the tile; white ones sit inside it */
  logoFit?: "cover" | "contain";
  summary: string;
  highlights: string[];
  link?: { href: string; label: string; external: boolean };
  /** This website's own company */
  current?: boolean;
};

export const groupCompanies: GroupCompany[] = [
  {
    slug: "agencies",
    name: "Greenway Agencies",
    kind: "Foreign employment",
    since: "Since 1986",
    logo: agenciesLogo,
    logoFit: "cover",
    summary:
      "Where the group began. A foreign employment agency licensed by the Sri Lanka Bureau of Foreign Employment, connecting Sri Lankan workers with jobs abroad in homes, construction, hotels and security.",
    highlights: [
      "SLBFE licence No. 788",
      "Jobs in Japan, South Korea, Israel, Cyprus, Singapore and the Gulf",
      "Training centre for housekeeping, caregiving and languages (Japanese, Korean, English, Arabic)",
    ],
    link: {
      href: "https://greenway.lk/",
      label: "greenway.lk",
      external: true,
    },
  },
  {
    slug: "lands",
    name: "Greenway Lands",
    kind: "Land & homes",
    since: "Since 2007",
    logo: landsLogo,
    logoFit: "contain",
    summary:
      "Land blocks, gated communities and villas across the Kurunegala district, with surveying, legal work and valuation handled by its own team. Every block sold gets trees planted, part of its “green city” idea.",
    highlights: [
      "Land and housing projects around Kurunegala",
      "In-house surveyors and legal officers",
      "“The best investment on Earth is earth”",
    ],
    link: {
      href: "https://greenwaylands.com/",
      label: "greenwaylands.com",
      external: true,
    },
  },
  {
    slug: "unique",
    name: "Unique International College",
    kind: "English-medium school",
    logo: uniqueLogo,
    logoFit: "cover",
    summary:
      "A private, English-medium school in Kurunegala, giving local children an international-style education close to home.",
    highlights: ["English-medium education", "Kurunegala"],
    link: {
      href: "https://www.facebook.com/uickurunegala",
      label: "Facebook page",
      external: true,
    },
  },
  {
    slug: "technical",
    name: "Greenway Technical College",
    kind: "Technical training",
    since: "Est. 2024",
    logo: technicalLogo,
    logoFit: "contain",
    summary:
      "Hands-on courses in the trades employers abroad ask for, so people with no experience can build real skills before they travel.",
    highlights: [
      "Electrical, plumbing, welding, masonry and tiling",
      "Shuttering carpentry, refrigeration and air conditioning",
      "Short courses and NVQ courses",
    ],
    link: {
      href: "https://www.facebook.com/profile.php?id=61556302949686",
      label: "Facebook page",
      external: true,
    },
  },
  {
    slug: "manasa",
    name: "Manasa Sangarawa",
    kind: "Part of Greenway Group",
    // TODO(owner): a one-line description, what it does and since when, and a logo (public/images/companies/)
    summary:
      "A member of Greenway Group. Follow its Facebook page for its latest news.",
    highlights: [],
    link: {
      href: "https://www.facebook.com/manasa.sangarawa",
      label: "Facebook page",
      external: true,
    },
  },
  {
    slug: "visa",
    name: "Greenway Visa Center",
    kind: "Visa guidance",
    logo: visaLogo,
    logoFit: "contain",
    summary:
      "The newest company in the group. Honest guidance on student, tourist and visitor visas and IELTS preparation, from the first chat to the day you fly.",
    highlights: [
      "Student visas for 7 study destinations",
      "Tourist visas for 11 countries",
      "Free consultations, in office or online",
    ],
    link: { href: "/services", label: "Our services", external: false },
    current: true,
  },
];

export type GroupMilestone = { when: string; title: string; text: string };

/** Only dates a source confirms. Add more as the owner provides them. */
export const groupMilestones: GroupMilestone[] = [
  {
    when: "1986",
    title: "Greenway Agencies opens in Kurunegala",
    text: "Under the leadership of Dr. Santha Jayasundara, Greenway starts helping Sri Lankan workers find jobs abroad.",
  },
  {
    when: "2007",
    title: "Greenway Lands is founded",
    text: "The group moves into land and housing, building gated communities and residencies around Kurunegala.",
  },
  {
    when: "2024",
    title: "Greenway Technical College opens",
    text: "Trade courses and NVQ training give people the practical skills overseas employers look for.",
  },
  {
    when: "2025",
    title: "Honoured for 40 years of service",
    text: "The Sri Lanka Bureau of Foreign Employment honours Greenway Agencies at the President’s House for four decades of service.",
  },
  {
    when: "Today",
    title: "Greenway Visa Center",
    text: "The newest company brings the group’s experience abroad to students, travellers and families applying for visas.",
  },
];

export const chairman = {
  name: "Dr. Santha Jayasundara",
  role: "Chairman, Greenway Group",
  // From the Chairman's message on greenway.lk
  quote:
    "This is more than a service. This is about building bridges, uplifting communities, and supporting a vision of hope and resilience.",
};
