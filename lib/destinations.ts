import { destinations, type Destination } from "@/lib/site";

/*
 * Destination page content (/destinations/[slug]). General guidance only — requirements
 * change, so keep fees, thresholds and visa rules out and point visitors to a consultant.
 */

export type DestinationDetail = {
  intro: string;
  highlights: { title: string; desc: string }[];
  /** Service slugs most relevant to this destination */
  services: string[];
  /** Destination-specific point to add to the "things to check" list */
  note?: string;
};

const details: Record<string, DestinationDetail> = {
  japan: {
    intro:
      "Japan combines respected universities with a well-established route through Japanese language schools — a popular first step for students who want to study, and build a career, in Japan.",
    highlights: [
      { title: "Language school pathway", desc: "Start with Japanese language study, then move on to college or university." },
      { title: "Universities and colleges", desc: "Degree programmes and practical, career-focused vocational colleges." },
      { title: "Technology and engineering", desc: "A strong choice for technical and engineering fields." },
      { title: "Safe, modern cities", desc: "Excellent public transport and a high quality of life." },
    ],
    services: ["student-visa", "support-services", "visitor-visa"],
    note: "Your Japanese language level, as many programmes ask for it",
  },
  australia: {
    intro:
      "Australia is one of the most popular choices for Sri Lankan students, with options from secondary school to postgraduate study — and visas that let a parent stay with a younger student.",
    highlights: [
      { title: "Universities and vocational education", desc: "A wide choice of degrees, diplomas and practical courses." },
      { title: "Schooling for ages 12–17", desc: "Secondary education with welfare arrangements for younger students." },
      { title: "Guardian visa for parents", desc: "Eligible parents or relatives can stay with a student under 18." },
      { title: "Multicultural cities", desc: "Large Sri Lankan communities and a welcoming lifestyle." },
    ],
    services: ["student-visa", "schooling-visa", "guardian-visa", "ielts-preparation", "pr-pathways", "visitor-visa"],
  },
  "new-zealand": {
    intro: "New Zealand offers high-quality universities and polytechnics in a safe, welcoming setting, with study options that can include work rights.",
    highlights: [
      { title: "Universities and polytechnics", desc: "Academic degrees and hands-on, career-focused programmes." },
      { title: "Study with work rights", desc: "Many students can work part-time while studying — conditions apply." },
      { title: "Smaller classes", desc: "Supportive learning with close contact with lecturers." },
      { title: "Safe and friendly", desc: "A relaxed lifestyle and stunning natural surroundings." },
    ],
    services: ["student-visa", "ielts-preparation", "pr-pathways", "visitor-visa"],
  },
  "united-kingdom": {
    intro: "The UK is home to historic universities and many one-year master’s programmes, helping students graduate sooner with a globally recognised degree.",
    highlights: [
      { title: "One-year master’s", desc: "Many postgraduate programmes take a single year." },
      { title: "Globally recognised degrees", desc: "Qualifications valued by employers worldwide." },
      { title: "Wide choice of subjects", desc: "From business and law to engineering and the arts." },
      { title: "English-speaking", desc: "Study and live in English every day." },
    ],
    services: ["student-visa", "ielts-preparation", "visitor-visa", "support-services"],
  },
  sweden: {
    intro: "Sweden is known for innovation, sustainability and a collaborative teaching style, with many programmes taught in English.",
    highlights: [
      { title: "Innovation-led programmes", desc: "Strong links between universities, research and industry." },
      { title: "English-taught master’s", desc: "A wide range of postgraduate programmes in English." },
      { title: "Sustainability focus", desc: "Leading programmes in environment, energy and design." },
      { title: "High quality of life", desc: "Safe cities and a healthy work–life balance." },
    ],
    services: ["student-visa", "support-services", "visitor-visa"],
  },
  france: {
    intro: "France offers renowned business and engineering schools, with a growing number of programmes taught in English alongside French.",
    highlights: [
      { title: "Business and engineering schools", desc: "Respected grandes écoles and specialist institutions." },
      { title: "English and French programmes", desc: "Choose English-taught courses or improve your French." },
      { title: "Central location in Europe", desc: "Easy travel across Europe during your studies." },
      { title: "Rich culture", desc: "Art, history and cuisine in every city." },
    ],
    services: ["student-visa", "visitor-visa", "support-services"],
    note: "French language requirements for French-taught programmes",
  },
  canada: {
    intro: "Canada attracts students with respected colleges and universities, practical programmes and options to consider after graduation.",
    highlights: [
      { title: "Colleges and universities", desc: "Diplomas, degrees and postgraduate certificates." },
      { title: "Co-op and practical learning", desc: "Many programmes include work placements." },
      { title: "Multicultural communities", desc: "Welcoming cities with diverse populations." },
      { title: "Future pathways", desc: "Ask us about options after graduation — rules change, so we’ll check the current position." },
    ],
    services: ["student-visa", "pr-pathways", "ielts-preparation", "visitor-visa"],
  },
  ireland: {
    intro: "Ireland is an English-speaking hub for technology and pharmaceutical companies, with universities that have strong links to industry.",
    highlights: [
      { title: "Tech and pharma links", desc: "Many global companies have European offices in Ireland." },
      { title: "English-speaking", desc: "Study and live in an English-speaking country in Europe." },
      { title: "Industry-connected universities", desc: "Programmes shaped with employers in mind." },
      { title: "Friendly culture", desc: "Known for a warm welcome for international students." },
    ],
    services: ["student-visa", "ielts-preparation", "visitor-visa"],
  },
};

export const thingsToCheck = [
  "Entry requirements for your chosen course",
  "English test scores (or other language requirements)",
  "Proof of funds for tuition and living costs",
  "Intake dates and application deadlines",
  "Current rules on working while studying and after graduation",
];

export function getDestination(slug: string): (Destination & DestinationDetail) | undefined {
  const base = destinations.find((d) => d.slug === slug);
  const detail = details[slug];
  return base && detail ? { ...base, ...detail } : undefined;
}
