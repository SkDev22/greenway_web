// Site-wide content. Values in [BRACKETS] are placeholders to replace with real copy.

/** Public site address — used for canonical URLs, sitemap and structured data. */
export const SITE_URL = "https://greenwayvisacenter.lk";

export const contact = {
  name: "Greenway Visa Center",
  address: "No. 67 Colombo Road, Kurunegala",
  hours: "Mon–Sat, 8:00 AM – 5:00 PM",
  phoneDisplay: "037 7 100 170",
  phoneHref: "tel:0377100170",
  email: "kalharasahan78@gmail.com",
  /** WhatsApp runs on the mobile number, not the office landline */
  whatsappDisplay: "071 637 8320",
  whatsappHref: "https://wa.me/94716378320",
  /** Opens the Greenway Visa Center Google Maps listing (CID from the embed code below). */
  mapsHref: "https://maps.google.com/?cid=14128102534659002021",
  /** Google Maps → Share → "Embed a map" → the iframe's src. Shown on Home and Contact. */
  mapEmbedSrc:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3760.090597180259!2d80.36135707476261!3d7.484970692526993!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ae33b006a2e23ab%3A0xc4111a66c0a54ea5!2sGreenway%20Visa%20Center!5e1!3m2!1sen!2slk!4v1794713938937!5m2!1sen!2slk",
  facebookHref: "https://www.facebook.com/greenwayagencies0788/",
  instagramHref: "https://www.instagram.com/greenwayvisacenter/",
  tiktokHref: "https://www.tiktok.com/@greenwayvisacenter",
} as const;

export const mainNav = [
  { label: "Home", href: "/" },
  { label: "Services", mega: "services" },
  { label: "Destinations", mega: "destinations" },
  { label: "IELTS", href: "/#ielts" },
  { label: "About", href: "/about" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
] as const;

export const serviceGroups = [
  {
    title: "Study Abroad",
    href: "/services#study",
    items: [
      { title: "Student Visa", desc: "Universities & colleges", href: "/services/student-visa" },
      { title: "Schooling Visa", desc: "Australia, ages 12–17", href: "/services/schooling-visa" },
      { title: "Guardian Visa", desc: "Parents in Australia", href: "/services/guardian-visa" },
      { title: "IELTS Preparation", desc: "New batch open", href: "/services/ielts-preparation" },
    ],
  },
  {
    title: "Migration & PR",
    href: "/services#migration",
    items: [
      { title: "PR Pathways", desc: "Skilled migration", href: "/services/pr-pathways" },
      { title: "Points assessment", desc: "Know where you stand", href: "/services/pr-pathways#points-assessment" },
      { title: "Skills assessment", desc: "Document guidance", href: "/services/pr-pathways#skills-assessment" },
    ],
  },
  {
    title: "Travel & Visit",
    href: "/services#travel",
    items: [
      { title: "Tourist Visa", desc: "Holidays abroad", href: "/services/visitor-visa#tourist-visa" },
      { title: "Visitor Visa", desc: "See family overseas", href: "/services/visitor-visa#visitor-visa" },
      { title: "Travel guidance", desc: "Before you fly", href: "/services/visitor-visa#travel-guidance" },
    ],
  },
  {
    title: "Support Services",
    href: "/services#support",
    items: [
      { title: "Admission assistance", desc: "Course & offer letters", href: "/services/support-services#admission-assistance" },
      { title: "Scholarship guidance", desc: "Funding options", href: "/services/support-services#scholarship-guidance" },
      { title: "Interview preparation", desc: "Mock interviews", href: "/services/support-services#interview-preparation" },
      { title: "Pre-departure & arrival", desc: "Briefing and settling in", href: "/services/support-services#pre-departure-and-arrival" },
    ],
  },
] as const;

import type { StaticImageData } from "next/image";
import japanImage from "@/public/images/destinations/japan-mt-fuji.png";
import australiaImage from "@/public/images/destinations/australia-sydney-harbour.png";
import newZealandImage from "@/public/images/destinations/new-zealand-auckland.png";
import ukImage from "@/public/images/destinations/uk-london-campus.png";
import swedenImage from "@/public/images/destinations/sweden-stockholm.png";
import franceImage from "@/public/images/destinations/france-paris-riverside.png";
import canadaImage from "@/public/images/destinations/canada-toronto-university.png";
import irelandImage from "@/public/images/destinations/ireland-trinity-college.png";

export type Region = "apac" | "europe" | "na";

export type Destination = {
  /** URL segment: /destinations/[slug] */
  slug: string;
  name: string;
  code: string;
  short: string;
  long: string;
  /** Photo description — shown on the placeholder until `image` is set. */
  photo: string;
  region: Region;
  /** `position` is the CSS object-position that keeps the landmark in the 16:10 crop. */
  image?: { src: StaticImageData; position: string };
};

export const destinations: Destination[] = [
  { slug: "japan", name: "Japan", code: "JP", short: "Language & university", long: "Language schools & universities", photo: "Tokyo skyline with Mt Fuji", region: "apac", image: { src: japanImage, position: "center 38%" } },
  { slug: "australia", name: "Australia", code: "AU", short: "Student · Guardian", long: "Student · Guardian · Schooling", photo: "Sydney Harbour at dusk", region: "apac", image: { src: australiaImage, position: "center 36%" } },
  { slug: "new-zealand", name: "New Zealand", code: "NZ", short: "Study + work", long: "Study with work rights", photo: "Auckland waterfront", region: "apac", image: { src: newZealandImage, position: "65% center" } },
  { slug: "united-kingdom", name: "United Kingdom", code: "UK", short: "1-year master’s", long: "1-year master’s options", photo: "London campus quad", region: "europe", image: { src: ukImage, position: "center 30%" } },
  { slug: "sweden", name: "Sweden", code: "SE", short: "Innovation", long: "Innovation-led programmes", photo: "Stockholm old town", region: "europe", image: { src: swedenImage, position: "center 20%" } },
  { slug: "france", name: "France", code: "FR", short: "Business & engineering", long: "Business & engineering", photo: "Paris riverside", region: "europe", image: { src: franceImage, position: "center 72%" } },
  { slug: "canada", name: "Canada", code: "CA", short: "Study & PR", long: "Study and PR pathways", photo: "Toronto university", region: "na", image: { src: canadaImage, position: "center 25%" } },
  { slug: "ireland", name: "Ireland", code: "IE", short: "Tech hub", long: "Tech & pharma hub", photo: "Dublin Trinity College", region: "europe", image: { src: irelandImage, position: "center" } },
];

export const quickPaths = [
  { n: "01", title: "Study abroad", sub: "Student visa", href: "/eligibility?goal=study" },
  { n: "02", title: "Migrate (PR)", sub: "Skilled pathways", href: "/eligibility?goal=pr" },
  { n: "03", title: "Visit family", sub: "Visitor visa", href: "/eligibility?goal=visit" },
  { n: "04", title: "Travel", sub: "Tourist visa", href: "/eligibility?goal=travel" },
  { n: "05", title: "Prepare for IELTS", sub: "New batch open", href: "/services/ielts-preparation" },
] as const;

export const visaCategories = [
  { title: "Student Visa", desc: "From university choice to visa grant, step by step.", icon: "graduation", href: "/services/student-visa" },
  { title: "Guardian Visa", desc: "Stay in Australia with your child while they study.", icon: "family", href: "/services/guardian-visa" },
  { title: "Schooling Visa", desc: "Australian schooling for students aged 12–17.", icon: "school", href: "/services/schooling-visa" },
  { title: "Visitor / Tourist", desc: "Visit family or travel, with documents done right.", icon: "send", href: "/services/visitor-visa" },
  { title: "PR Pathways", desc: "Skilled migration options and points assessment.", icon: "flag", href: "/services/pr-pathways" },
] as const;

export const steps = [
  { title: "Free consultation", desc: "Tell us your goals. We listen first." },
  { title: "Eligibility & planning", desc: "Courses, countries and a realistic plan." },
  { title: "Documents & application", desc: "We prepare and review every document." },
  { title: "Visa appointment & interview prep", desc: "Booking help and mock interviews." },
  { title: "Pre-departure & arrival", desc: "Briefing before you fly, support when you land." },
] as const;

export const whyUs = [
  { title: "40+ years of Greenway Group heritage", desc: "The newest company in a group families have trusted for four decades." },
  { title: "Transparent process", desc: "Clear steps, clear fees, and honest advice about your chances." },
  { title: "End-to-end support", desc: "From the first chat to settling in after you arrive." },
  { title: "Scholarship guidance", desc: "We help you find funding and write strong applications." },
  { title: "Interview preparation", desc: "Practice sessions so you walk in confident." },
] as const;

export const ieltsModules = [
  { title: "Listening", desc: "Accent practice & timed tasks" },
  { title: "Reading", desc: "Skimming, scanning, question types" },
  { title: "Writing", desc: "Task 1 & 2 with marked feedback" },
  { title: "Speaking", desc: "One-to-one mock interviews" },
] as const;

export const testimonials = [
  { quote: "[Client's own words about their experience — 2–3 sentences, with permission.]", name: "[Client name]", dest: "[Destination]", visa: "[Visa type]" },
  { quote: "[Client's own words about their experience — 2–3 sentences, with permission.]", name: "[Client name]", dest: "[Destination]", visa: "[Visa type]" },
  { quote: "[Client's own words about their experience — 2–3 sentences, with permission.]", name: "[Client name]", dest: "[Destination]", visa: "[Visa type]" },
] as const;

export const faqs = [
  { q: "Are consultations really free?", a: "Yes. Every consultation — in our Kurunegala office or online — is free and carries no obligation, not just the first one." },
  { q: "Which countries can you help me study in?", a: "Japan, Australia, New Zealand, the United Kingdom, Sweden, France, Canada and Ireland." },
  { q: "Do I need IELTS to apply for a student visa?", a: "Most destinations ask for an English test. Requirements differ by country and course; we will tell you exactly what applies to you." },
  { q: "Can parents apply for an Australian Guardian Visa?", a: "Yes. A parent or relative can apply to stay with a student under 18 studying in Australia. We guide the whole application." },
  { q: "How long does a visa application take?", a: "It depends on the visa and the country. We give you a realistic timeline at your consultation." },
  { q: "Can you help with scholarships?", a: "Yes. We help you find scholarships that match your profile and prepare strong applications." },
  { q: "Do you offer online consultations?", a: "Yes. Book an online session and talk to a consultant from home." },
] as const;

export const enquiryServices = [
  "Student Visa",
  "Australian Schooling Visa",
  "Guardian Visa (Australia)",
  "Migration & PR",
  "Tourist Visa",
  "Visitor Visa",
  "IELTS Preparation",
] as const;

export const contactMethods = ["WhatsApp", "Phone call", "Email"] as const;

/** Maps ?goal= on /eligibility to the first question's answer. */
export const GOAL_PARAM: Record<string, string> = {
  study: "Study abroad",
  pr: "Migrate (PR)",
  visit: "Visit family",
  travel: "Travel / tourism",
};
