import type { StaticImageData } from "next/image";
import officeImage from "@/public/images/hero-office.png";
import graduateImage from "@/public/images/ielts-graduate.png";
import ukImage from "@/public/images/destinations/uk-london-campus.png";
import australiaImage from "@/public/images/destinations/australia-sydney-harbour.png";
import canadaImage from "@/public/images/destinations/canada-toronto-university.png";
import franceImage from "@/public/images/destinations/france-paris-riverside.png";
import irelandImage from "@/public/images/destinations/ireland-trinity-college.png";
import type { enquiryServices } from "@/lib/site";

/*
 * Service pages (/services/[slug]). General guidance only — have a consultant review
 * the wording, and keep fees and country-specific rules out of these evergreen pages.
 */

export type ServiceGroup = "study" | "migration" | "travel" | "support";

export const serviceGroupLabels: Record<ServiceGroup, string> = {
  study: "Study Abroad",
  migration: "Migration & PR",
  travel: "Travel & Visit",
  support: "Support Services",
};

export type ServiceIcon = "graduation" | "family" | "school" | "send" | "flag" | "book" | "compass";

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
  /** Each item gets an anchor id from its title (e.g. #points-assessment) */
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

export const services: Service[] = [
  {
    slug: "student-visa",
    title: "Student Visa",
    group: "study",
    icon: "graduation",
    short: "From university choice to visa grant, step by step.",
    lead: "Study at a university or college abroad with a clear plan — the right course, the right country and a complete, carefully checked visa application.",
    forWho: [
      "Students who have finished O/L, A/L, a diploma or a degree",
      "Graduates planning a master’s or postgraduate qualification",
      "Parents who want honest advice about options and costs",
    ],
    help: [
      { title: "Course and university selection", desc: "We match your results, budget and goals to suitable courses and institutions." },
      { title: "Applications and offer letters", desc: "We prepare and submit your applications and follow up with institutions." },
      { title: "Visa documentation", desc: "We tell you exactly what’s needed and review every document before submission." },
      { title: "Financial documents", desc: "We help you present funds and sponsor documents clearly and correctly." },
      { title: "Interview preparation", desc: "Mock interviews so you can explain your plans with confidence." },
      { title: "Pre-departure briefing", desc: "Accommodation, travel and what to expect in your first weeks." },
    ],
    prepare: [
      "Passport valid for your whole course",
      "O/L, A/L, diploma or degree certificates and transcripts",
      "English test results (IELTS or equivalent), if available",
      "Details of who will fund your studies",
      "Any work experience letters",
    ],
    faqs: [
      { q: "Do I need IELTS before I apply?", a: "Most courses ask for an English test, but requirements differ. We’ll confirm what your course needs, and you can prepare with our IELTS classes." },
      { q: "When should I start?", a: "Ideally 6–12 months before your intended intake. Starting early gives you more course and scholarship choices." },
      { q: "Can you help with scholarships?", a: "Yes — we help you find scholarships that match your profile and prepare strong applications." },
    ],
    destinations: ["japan", "australia", "new-zealand", "united-kingdom", "sweden", "france", "canada", "ireland"],
    enquiry: "Student Visa",
    image: ukImage,
    imagePosition: "center 30%",
  },
  {
    slug: "schooling-visa",
    title: "Schooling Visa",
    group: "study",
    icon: "school",
    short: "Australian schooling for students aged 12–17.",
    lead: "Give your child an international secondary education in Australia, with guidance on schools, applications and arrangements for their care and wellbeing.",
    forWho: ["Students aged 12–17", "Families considering secondary school in Australia", "Parents who plan to accompany their child (see Guardian Visa)"],
    help: [
      { title: "School selection", desc: "We help you compare schools by location, programme and cost." },
      { title: "Enrolment and offers", desc: "We manage applications and enrolment documents with the school." },
      { title: "Welfare arrangements", desc: "We explain the care and accommodation arrangements required for younger students." },
      { title: "Visa application", desc: "We prepare the application and review every document with you." },
      { title: "Guardian options", desc: "We advise whether a parent or relative can stay with the student." },
    ],
    prepare: ["Student’s passport and birth certificate", "Recent school reports", "Parents’ passports and financial documents", "Details of guardian or accommodation plans"],
    faqs: [
      { q: "Can a parent stay in Australia with the student?", a: "In many cases a parent or eligible relative can apply for a Guardian Visa. We’ll check what applies to your family." },
      { q: "Does my child need an English test?", a: "Requirements depend on the school and programme. Some schools offer English preparation before regular classes." },
    ],
    destinations: ["australia"],
    enquiry: "Australian Schooling Visa",
    image: australiaImage,
    imagePosition: "center 36%",
  },
  {
    slug: "guardian-visa",
    title: "Guardian Visa",
    group: "study",
    icon: "family",
    short: "Stay in Australia with your child while they study.",
    lead: "Stay with your child in Australia while they study, so they have family support close by. We guide parents and relatives through every step.",
    forWho: ["Parents of students under 18 studying in Australia", "Eligible relatives acting as the student’s guardian"],
    help: [
      { title: "Eligibility check", desc: "We confirm whether you can apply as the student’s guardian." },
      { title: "Document preparation", desc: "Relationship, financial and accommodation documents, prepared and reviewed with you." },
      { title: "Coordinated applications", desc: "We align your application with your child’s student visa and school enrolment." },
      { title: "Living in Australia", desc: "Practical guidance on accommodation, schooling logistics and settling in." },
    ],
    prepare: ["Your passport and your child’s passport", "Proof of your relationship to the student", "Financial documents showing you can support your stay", "Your child’s school enrolment details"],
    faqs: [
      { q: "Can the guardian work in Australia?", a: "Guardian visas usually come with conditions on work. We’ll explain the current conditions before you apply." },
      { q: "Can we apply at the same time as the student visa?", a: "Often yes — applying together keeps the timeline aligned. We’ll plan the order with you." },
    ],
    destinations: ["australia"],
    enquiry: "Guardian Visa (Australia)",
    image: officeImage,
  },
  {
    slug: "visitor-visa",
    title: "Visitor & Tourist Visa",
    group: "travel",
    icon: "send",
    short: "Visit family or travel, with documents done right.",
    lead: "Whether you’re visiting family, attending a graduation or travelling for a holiday, we help you prepare a clear, well-documented application.",
    forWho: ["Parents and relatives visiting family abroad", "Travellers planning a holiday", "Families attending graduations and special events"],
    help: [
      { title: "Tourist Visa", desc: "Holiday travel with a clear itinerary, bookings and supporting documents." },
      { title: "Visitor Visa", desc: "Visiting family or friends, with invitation and relationship documents prepared." },
      { title: "Travel guidance", desc: "What to carry, arrival requirements and practical tips before you fly." },
      { title: "Appointment booking", desc: "Help booking visa centre or biometrics appointments where required." },
    ],
    prepare: ["Valid passport", "Invitation letter (if visiting family)", "Bank statements and employment or business documents", "Travel plans and accommodation details"],
    faqs: [
      { q: "How early should I apply?", a: "Processing times vary by country and season. Talk to us a few months before you plan to travel." },
      { q: "Does a visitor visa let me work or study?", a: "Generally no — visitor visas are for short visits. We’ll advise on the right visa for your purpose." },
    ],
    destinations: ["australia", "new-zealand", "united-kingdom", "canada", "france", "japan", "ireland", "sweden"],
    enquiry: "Visitor Visa",
    image: franceImage,
    imagePosition: "center 72%",
  },
  {
    slug: "pr-pathways",
    title: "Migration & PR Pathways",
    group: "migration",
    icon: "flag",
    short: "Skilled migration options and points assessment.",
    lead: "Explore skilled migration and permanent residency pathways with an honest assessment of where you stand today and what would strengthen your profile.",
    forWho: ["Skilled professionals and graduates with work experience", "Students planning their options after graduation", "Families exploring a long-term move"],
    help: [
      { title: "Points assessment", desc: "We estimate your points from age, qualifications, English and experience." },
      { title: "Skills assessment", desc: "Guidance on getting your qualifications and experience assessed by the right authority." },
      { title: "Pathway planning", desc: "A realistic plan comparing the options open to you." },
      { title: "Application support", desc: "Document checklists and careful review before every submission." },
    ],
    prepare: ["CV with detailed work history", "Qualification certificates and transcripts", "Employment reference letters", "English test results, if available"],
    faqs: [
      { q: "How do I know if I qualify?", a: "Start with a free consultation. We’ll do an initial points assessment and explain your options honestly." },
      { q: "Does a higher English score help?", a: "In many points-based systems, yes. Our IELTS classes can help you reach a higher band." },
    ],
    destinations: ["australia", "canada", "new-zealand"],
    enquiry: "Migration & PR",
    image: canadaImage,
    imagePosition: "center 25%",
  },
  {
    slug: "ielts-preparation",
    title: "IELTS Preparation",
    group: "study",
    icon: "book",
    short: "Professional trainers, mock exams and small classes.",
    lead: "Prepare for IELTS with professional trainers, full mock exams and individual feedback, in small classes so every student gets attention.",
    forWho: ["Students applying to study abroad", "Professionals preparing for migration", "Anyone who needs IELTS Academic or General Training"],
    help: [
      { title: "Listening", desc: "Accent practice and timed tasks." },
      { title: "Reading", desc: "Skimming, scanning and every question type." },
      { title: "Writing", desc: "Task 1 and Task 2 with marked feedback." },
      { title: "Speaking", desc: "One-to-one mock interviews with a trainer." },
      { title: "Mock exams", desc: "Full practice tests under exam conditions, with individual feedback." },
      { title: "Weekday and weekend classes", desc: "Choose a schedule that fits around school, university or work." },
    ],
    faqs: [
      // "{{ielts-next-batch}}" is replaced with the live answer from Admin → IELTS batches
      { q: "When does the next batch start?", a: "{{ielts-next-batch}}" },
      { q: "Academic or General Training?", a: "Academic is usually for university study; General Training is often for work and migration. We’ll confirm which you need." },
    ],
    destinations: ["australia", "new-zealand", "united-kingdom", "canada", "ireland"],
    enquiry: "IELTS Preparation",
    image: graduateImage,
    imagePosition: "center 20%",
  },
  {
    slug: "support-services",
    title: "Support Services",
    group: "support",
    icon: "compass",
    short: "Admissions, scholarships, interviews and arrival support.",
    lead: "Extra help at every stage of your journey — from university admissions and scholarships to interview practice and settling in after you arrive.",
    forWho: ["Students applying to universities and colleges", "Anyone preparing for a visa interview", "Students and families getting ready to travel"],
    help: [
      { title: "Admission assistance", desc: "Course shortlists, applications and offer letters, managed with you." },
      { title: "Scholarship guidance", desc: "Finding awards that match your profile and writing strong applications." },
      { title: "Interview preparation", desc: "Mock interviews and feedback so you walk in confident." },
      { title: "Pre-departure and arrival", desc: "Briefings on travel, accommodation and your first weeks abroad." },
    ],
    faqs: [
      { q: "Can I use these services on their own?", a: "Yes. Talk to us about the help you need — consultations are always free." },
    ],
    destinations: ["japan", "australia", "new-zealand", "united-kingdom", "sweden", "france", "canada", "ireland"],
    enquiry: "Student Visa",
    image: irelandImage,
  },
];

export function getService(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

export function servicesByGroup(): { group: ServiceGroup; label: string; items: Service[] }[] {
  return (Object.keys(serviceGroupLabels) as ServiceGroup[]).map((group) => ({
    group,
    label: serviceGroupLabels[group],
    items: services.filter((s) => s.group === group),
  }));
}
