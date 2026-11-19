import type { Metadata } from "next";
import { LegalPage } from "@/components/content/legal-page";
import { getContact } from "@/lib/settings";
import { LEGAL_UPDATED } from "@/lib/legal";
import type { ContactInfo } from "@/lib/settings/schema";
import type { Block } from "@/lib/content";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms that apply when you use the Greenway Visa Center website and our consultation services.",
  alternates: { canonical: "/terms" },
};

// DRAFT — review with a legal adviser before launch.
const buildBlocks = (contact: ContactInfo): Block[] => [
  { type: "h2", text: "About these terms" },
  {
    type: "p",
    text: `These terms apply to your use of this website, operated by ${contact.name}, ${contact.address}, Sri Lanka. By using the website you agree to them. Separate written terms apply when you engage us to handle an application.`,
  },
  { type: "h2", text: "Information on this website" },
  {
    type: "p",
    text: "Our articles, guides and the eligibility check give general information only. They are not legal or immigration advice for your situation. Visa rules, fees and requirements change often and differ by country, course and applicant — always confirm the current details with a consultant before you act.",
  },
  { type: "h2", text: "The eligibility check" },
  { type: "p", text: "The free eligibility check gives an initial guide based on your answers. It is not a decision on any visa or admission, and it does not guarantee that you will be eligible or that an application will succeed." },
  { type: "h2", text: "Consultations and services" },
  {
    type: "ul",
    items: [
      "Consultations, in our office or online, are free and carry no obligation.",
      "If you ask us to act for you, we will agree the scope of work and any service fees with you in writing before we start. [Add details of your fee and refund terms.]",
      "Government visa fees, test fees, tuition and other third-party charges are separate and paid as required by those organisations.",
    ],
  },
  { type: "h2", text: "No guarantee of outcomes" },
  {
    type: "p",
    text: "Decisions on visas, admissions and scholarships are made by governments and institutions, not by us. We prepare applications carefully, but we cannot guarantee any result or processing time.",
  },
  { type: "h2", text: "Your responsibilities" },
  { type: "ul", items: ["Give us information and documents that are true, complete and up to date.", "Tell us promptly if your circumstances change.", "Keep copies of documents you send us."] },
  { type: "h2", text: "Links to other websites" },
  { type: "p", text: "This website links to other sites, such as Google Maps, WhatsApp and social media. We are not responsible for their content or how they handle your information." },
  { type: "h2", text: "Intellectual property" },
  { type: "p", text: "The content, design and logo on this website belong to Greenway Visa Center or are used with permission. Please do not copy them for commercial use without our written consent." },
  { type: "h2", text: "Liability" },
  { type: "p", text: "We take care to keep the website accurate and available, but we do not accept liability for loss caused by relying on general information on the website, or by the website being temporarily unavailable, to the extent permitted by law." },
  { type: "h2", text: "Governing law" },
  { type: "p", text: "These terms are governed by the laws of Sri Lanka." },
  { type: "h2", text: "Contact us" },
  { type: "p", text: `Questions about these terms? Email ${contact.email} or call ${contact.phoneDisplay}.` },
];

export default async function TermsPage() {
  const blocks = buildBlocks(await getContact());
  return (
    <LegalPage
      breadcrumb="Terms of Use"
      title="Terms of Use"
      lead="The terms that apply when you use our website and services."
      updated={LEGAL_UPDATED.terms}
      blocks={blocks}
    />
  );
}
