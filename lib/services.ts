import type { StaticImageData } from "next/image";
// import graduateImage from "@/public/images/ielts-graduate.png";
import graduation from "@/public/images/graduation.jpg";
import studyImage from "@/public/images/studyImage.jpg";
import ukImage from "@/public/images/destinations/uk-london-campus.jpg";
import travel from "@/public/images/destinations/travel.jpg";
import visit from "@/public/images/destinations/visit.jpg";
import help from "@/public/images/help.jpg";
import {
  studyDestinations,
  touristDestinations,
  type enquiryServices,
} from "@/lib/site";

/*
 * Service pages (/services/[slug]). General guidance only — have a consultant review
 * the wording, and keep fees and country-specific rules out of these evergreen pages.
 */

export type ServiceGroup = "study" | "travel" | "support";

export const serviceGroupLabels: Record<ServiceGroup, string> = {
  study: "Study Abroad",
  travel: "Travel & Visit",
  support: "Support Services",
};

export type ServiceIcon =
  | "graduation"
  | "family"
  | "school"
  | "send"
  | "flag"
  | "book"
  | "compass"
  | "plane";

export type Service = {
  slug: string;
  title: string;
  group: ServiceGroup;
  icon: ServiceIcon;
  /** One line for cards */
  short: string;
  /** Intro paragraph under the page title */
  lead: string;
  forWho: string[];
  /** Each item gets an anchor id from its title (e.g. #admission-assistance) */
  help: { title: string; desc: string }[];
  prepare?: string[];
  faqs: { q: string; a: string }[];
  /** Destination slugs this service is most relevant to */
  destinations: string[];
  /** Value for the contact form's "Service interested in" select */
  enquiry: (typeof enquiryServices)[number];
  image: StaticImageData;
  imagePosition?: string;
};

const studySlugs = studyDestinations.map((d) => d.slug);
const touristSlugs = touristDestinations.map((d) => d.slug);

export const services: Service[] = [
  {
    slug: "student-visa",
    title: "Student Visa",
    group: "study",
    icon: "graduation",
    short: "From university choice to visa grant, step by step.",
    lead: "Study at a university, college or language school abroad with a clear plan, the right course, the right country and a complete, carefully checked visa application.",
    forWho: [
      "Students who have finished O/L, A/L, a diploma or a degree",
      "Graduates planning a master’s or postgraduate qualification",
      "Parents who want honest advice about options and costs",
    ],
    help: [
      {
        title: "Course and university selection",
        desc: "We match your results, budget and goals to suitable courses and institutions.",
      },
      {
        title: "Applications and offer letters",
        desc: "We prepare and submit your applications and follow up with institutions.",
      },
      {
        title: "Visa documentation",
        desc: "We tell you exactly what’s needed and review every document before submission.",
      },
      {
        title: "Financial documents",
        desc: "We help you present funds and sponsor documents clearly and correctly.",
      },
      {
        title: "Interview preparation",
        desc: "Mock interviews so you can explain your plans with confidence.",
      },
      {
        title: "Pre-departure briefing",
        desc: "Accommodation, travel and what to expect in your first weeks.",
      },
    ],
    prepare: [
      "Passport valid for your whole course",
      "O/L, A/L, diploma or degree certificates and transcripts",
      "English test results (IELTS or equivalent), if available",
      "Details of who will fund your studies",
      "Any work experience letters",
    ],
    faqs: [
      {
        q: "Which countries can I study in with your help?",
        a: "Japan, South Korea, the United Kingdom, Ireland, Austria, Canada and Sweden.",
      },
      {
        q: "Do I need IELTS before I apply?",
        a: "Most English-taught courses ask for an English test, but requirements differ. Japan and South Korea also have language-school routes. We’ll confirm what your course needs.",
      },
      {
        q: "When should I start?",
        a: "Ideally 6–12 months before your intended intake. Starting early gives you more course and scholarship choices.",
      },
      {
        q: "Can you help with scholarships?",
        a: "Yes — we help you find scholarships that match your profile and prepare strong applications.",
      },
    ],
    destinations: studySlugs,
    enquiry: "Student Visa",
    image: graduation,
    imagePosition: "center 30%",
  },
  {
    slug: "tourist-visa",
    title: "Tourist Visa",
    group: "travel",
    icon: "plane",
    short: "Holidays abroad, with a complete, well-prepared application.",
    lead: "Planning a holiday, a pilgrimage or a shopping trip? We prepare your tourist visa application with a clear checklist, so you can focus on the trip itself.",
    forWho: [
      "Families and couples planning a holiday",
      "Pilgrims and groups travelling together",
      "Business owners combining a trade fair with travel",
      "First-time travellers who want everything checked",
    ],
    help: [
      {
        title: "Document checklist",
        desc: "A clear list for your destination, your job or business and who is travelling.",
      },
      {
        title: "Application forms",
        desc: "We complete or review every form with you, online or on paper.",
      },
      {
        title: "Financial and employment documents",
        desc: "Bank statements, salary letters and business documents presented clearly.",
      },
      {
        title: "Itinerary and bookings",
        desc: "Help preparing a travel plan and the booking details many applications ask for.",
      },
      {
        title: "Appointments and submission",
        desc: "Help booking visa centre or biometrics appointments where they are needed.",
      },
      {
        title: "Travel guidance",
        desc: "What to carry, arrival requirements and practical tips before you fly.",
      },
    ],
    prepare: [
      "Passport valid for at least six months beyond your trip",
      "Recent passport-size photographs",
      "Bank statements for the last few months",
      "Employment letter, business registration or proof of studies",
      "Your planned travel dates and where you will stay",
    ],
    faqs: [
      {
        q: "Which countries do you handle tourist visas for?",
        a: "Dubai (UAE), Malaysia, India, Vietnam, China, Japan, Thailand, Turkey, Egypt, South Korea and the Philippines.",
      },
      {
        q: "How early should I apply?",
        a: "It depends on the country and the season. Some visas take a few days, others several weeks — talk to us as soon as you have rough dates.",
      },
      {
        q: "Can you handle a visa for my whole family or group?",
        a: "Yes. We prepare applications for families and groups together, so everyone’s documents match.",
      },
      {
        q: "Can I work on a tourist visa?",
        a: "No — tourist visas are for holidays and short visits. We’ll advise on the right visa if your plans are different.",
      },
    ],
    destinations: touristSlugs,
    enquiry: "Tourist Visa",
    image: travel,
    imagePosition: "center 38%",
  },
  {
    slug: "visitor-visa",
    title: "Visitor Visa",
    group: "travel",
    icon: "family",
    short: "Visit family or friends overseas, with documents done right.",
    lead: "Visiting a son or daughter studying abroad, attending a graduation or seeing relatives overseas? We help you prepare a clear, well-documented visitor visa application.",
    forWho: [
      "Parents visiting children who study or work abroad",
      "Relatives and friends invited by someone overseas",
      "Families attending graduations, weddings and special events",
    ],
    help: [
      {
        title: "Visitor visa application",
        desc: "Forms completed or reviewed with you, with nothing left out.",
      },
      {
        title: "Invitation and sponsor documents",
        desc: "We explain what your family member abroad needs to send you.",
      },
      {
        title: "Financial documents",
        desc: "Bank statements and income documents presented clearly.",
      },
      {
        title: "Appointment booking",
        desc: "Help booking visa centre or biometrics appointments where required.",
      },
      {
        title: "Travel guidance",
        desc: "What to carry, arrival requirements and practical tips before you fly.",
      },
    ],
    prepare: [
      "Valid passport",
      "Invitation letter from your family member or friend",
      "Their visa or residence details abroad",
      "Bank statements and employment or business documents",
      "Travel dates and where you will stay",
    ],
    faqs: [
      {
        q: "How early should I apply?",
        a: "Processing times vary by country and season. Talk to us a few months before you plan to travel.",
      },
      {
        q: "Does a visitor visa let me work or study?",
        a: "Generally no — visitor visas are for short visits. We’ll advise on the right visa for your purpose.",
      },
      {
        q: "Which countries do you cover?",
        a: "We most often help parents visit students in the UK, Ireland, Canada, Japan, South Korea, Austria and Sweden. Ask us about other countries.",
      },
    ],
    destinations: studySlugs,
    enquiry: "Visitor Visa",
    image: visit,
    imagePosition: "center 50%",
  },
  {
    slug: "ielts-preparation",
    title: "IELTS Preparation",
    group: "study",
    icon: "book",
    short: "Professional trainers, mock exams and small classes.",
    lead: "Prepare for IELTS with professional trainers, full mock exams and individual feedback, in small classes so every student gets attention.",
    forWho: [
      "Students applying to study abroad",
      "Professionals who need an English test score",
      "Anyone who needs IELTS Academic or General Training",
    ],
    help: [
      { title: "Listening", desc: "Accent practice and timed tasks." },
      { title: "Reading", desc: "Skimming, scanning and every question type." },
      { title: "Writing", desc: "Task 1 and Task 2 with marked feedback." },
      { title: "Speaking", desc: "One-to-one mock interviews with a trainer." },
      {
        title: "Mock exams",
        desc: "Full practice tests under exam conditions, with individual feedback.",
      },
      {
        title: "Weekday and weekend classes",
        desc: "Choose a schedule that fits around school, university or work.",
      },
    ],
    faqs: [
      // "{{ielts-next-batch}}" is replaced with the live answer from Admin → IELTS batches
      { q: "When does the next batch start?", a: "{{ielts-next-batch}}" },
      {
        q: "Academic or General Training?",
        a: "Academic is usually for university study; General Training is often for work. We’ll confirm which you need.",
      },
    ],
    destinations: ["united-kingdom", "ireland", "canada", "austria", "sweden"],
    enquiry: "IELTS Preparation",
    // image: graduateImage,
    image: studyImage,
    imagePosition: "center 20%",
  },
  {
    slug: "support-services",
    title: "Support Services",
    group: "support",
    icon: "compass",
    short: "Admissions, scholarships, interviews and arrival support.",
    lead: "Extra help at every stage of your journey. From university admissions and scholarships to interview practice and settling in after you arrive.",
    forWho: [
      "Students applying to universities and colleges",
      "Anyone preparing for a visa interview",
      "Students and families getting ready to travel",
    ],
    help: [
      {
        title: "Admission assistance",
        desc: "Course shortlists, applications and offer letters, managed with you.",
      },
      {
        title: "Scholarship guidance",
        desc: "Finding awards that match your profile and writing strong applications.",
      },
      {
        title: "Interview preparation",
        desc: "Mock interviews and feedback so you walk in confident.",
      },
      {
        title: "Pre-departure and arrival",
        desc: "Briefings on travel, accommodation and your first weeks abroad.",
      },
    ],
    faqs: [
      {
        q: "Can I use these services on their own?",
        a: "Yes. Talk to us about the help you need. Consultations are always free.",
      },
    ],
    destinations: studySlugs,
    enquiry: "Student Visa",
    image: help,
    imagePosition: "center 30%",
  },
];

export function getService(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

export function servicesByGroup(): {
  group: ServiceGroup;
  label: string;
  items: Service[];
}[] {
  return (Object.keys(serviceGroupLabels) as ServiceGroup[]).map((group) => ({
    group,
    label: serviceGroupLabels[group],
    items: services.filter((s) => s.group === group),
  }));
}
