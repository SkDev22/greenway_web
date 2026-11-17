import type { Metadata } from "next";
import { LegalPage } from "@/components/content/legal-page";
import { getContact } from "@/lib/settings";
import type { ContactInfo } from "@/lib/settings/schema";
import type { Block } from "@/lib/content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Greenway Visa Center collects, uses and protects the personal information you share with us.",
  alternates: { canonical: "/privacy" },
};

// DRAFT — review with a legal adviser (including against Sri Lanka's Personal Data Protection Act) before launch.
const buildBlocks = (contact: ContactInfo): Block[] => [
  { type: "h2", text: "Who we are" },
  {
    type: "p",
    text: `${contact.name} (“we”, “us”) is a visa and study-abroad consultancy at ${contact.address}, Sri Lanka, and part of Greenway Group. This policy explains how we handle personal information collected through this website and when you contact us.`,
  },
  { type: "h2", text: "Information we collect" },
  { type: "p", text: "We only collect information you choose to give us, for example when you:" },
  {
    type: "ul",
    items: [
      "Send an enquiry through our contact form: your name, phone or WhatsApp number, email address (optional), the service you are interested in, your preferred contact method and your message.",
      "Use the free eligibility check: your answers (such as goal, destination, age range, education, English test, work experience and budget range) and your contact details.",
      "Subscribe to visa updates: your email address.",
      "Call, message or visit us: the details you share during the conversation.",
    ],
  },
  { type: "p", text: "Please do not send passport scans, bank statements or other sensitive documents through the website forms. We will ask for these securely when they are needed." },
  { type: "h2", text: "How we use your information" },
  {
    type: "ul",
    items: [
      "To reply to your enquiry and give you advice about your options.",
      "To arrange consultations, IELTS classes and follow-up calls.",
      "To prepare and submit applications — only after you have asked us to act for you.",
      "To send visa updates by email, if you subscribed. You can unsubscribe at any time.",
      "To keep records required for our business and to improve our services.",
    ],
  },
  { type: "p", text: "We do not sell your personal information, and we do not use it for unrelated marketing." },
  { type: "h2", text: "Sharing your information" },
  {
    type: "p",
    text: "We only share your information when it is needed to provide the service you asked for — for example with universities, schools, IELTS test centres or visa authorities when we submit an application on your behalf — or when the law requires it. Our website and email providers process data for us under confidentiality obligations.",
  },
  { type: "h2", text: "How long we keep it" },
  { type: "p", text: "We keep enquiry details for as long as needed to help you and to meet legal and record-keeping obligations, then delete or anonymise them. [Add your retention period, e.g. “up to 3 years after our last contact”.]" },
  { type: "h2", text: "Keeping your information safe" },
  { type: "p", text: "We use reasonable technical and organisational measures to protect your information, including secure (HTTPS) connections and limited staff access. No method of transmission over the internet is completely secure, so please contact us if you have any concerns." },
  { type: "h2", text: "Cookies and third-party services" },
  {
    type: "p",
    text: "This website does not use advertising or tracking cookies. Some pages include a Google Maps map, and links to WhatsApp, Facebook and Instagram; those services may set their own cookies under their own privacy policies when you use them. [Update this section if you add analytics.]",
  },
  { type: "h2", text: "Your rights" },
  { type: "p", text: "You can ask us to:" },
  { type: "ul", items: ["Tell you what personal information we hold about you", "Correct information that is wrong or out of date", "Delete your information, where we are not required to keep it", "Stop sending you visa updates"] },
  { type: "p", text: `To make a request, email ${contact.email} or call ${contact.phoneDisplay}. We may need to confirm your identity first.` },
  { type: "h2", text: "Changes to this policy" },
  { type: "p", text: "We may update this policy from time to time. The “last updated” date at the top shows when it last changed." },
  { type: "h2", text: "Contact us" },
  { type: "p", text: `${contact.name}, ${contact.address}. Phone ${contact.phoneDisplay} · Email ${contact.email}. Office hours ${contact.hours}.` },
];

export default async function PrivacyPage() {
  const blocks = buildBlocks(await getContact());
  return (
    <LegalPage
      breadcrumb="Privacy Policy"
      title="Privacy Policy"
      lead="How we collect, use and protect the information you share with us."
      updated="[Publish date]"
      blocks={blocks}
    />
  );
}
