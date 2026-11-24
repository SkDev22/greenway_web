import type { StaticImageData } from "next/image";
import officeImage from "@/public/images/hero-office.png";
import graduateImage from "@/public/images/ielts-graduate.png";
import ukImage from "@/public/images/destinations/uk-london-campus.jpg";
import japanImage from "@/public/images/destinations/japan-mt-fuji.jpg";
import canadaImage from "@/public/images/destinations/canada-toronto-university.jpg";
import newZealandImage from "@/public/images/destinations/new-zealand-auckland.png";
import irelandImage from "@/public/images/destinations/ireland-trinity-college.jpg";

/*
 * Blog content. Articles are general guidance only — have a consultant review each one
 * before publishing, and keep country-specific rules (fees, thresholds) out of evergreen posts.
 * To add an article: append an object to `posts` (newest dates appear first automatically).
 */

export const categories = [
  { slug: "study", label: "Study" },
  { slug: "ielts", label: "IELTS" },
  { slug: "visas", label: "Visas" },
  { slug: "news", label: "News" },
] as const;

export type CategorySlug = (typeof categories)[number]["slug"];

import type { Block } from "@/lib/content";
export type { Block } from "@/lib/content";
export { headingId } from "@/lib/content";

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  category: CategorySlug;
  /** ISO date, YYYY-MM-DD */
  date: string;
  author: string;
  cover: StaticImageData;
  /** CSS object-position for the cover crop */
  coverPosition?: string;
  body: Block[];
};

const TEAM = "Greenway Visa Center team";

const posts: Post[] = [
  {
    slug: "ielts-new-batch-registration-open",
    title: "IELTS new batch registration is now open",
    excerpt:
      "Our next IELTS preparation batch starts soon, with weekday and weekend classes, mock exams and individual feedback. Seats are limited.",
    category: "news",
    date: "2026-11-10",
    author: TEAM,
    cover: officeImage,
    body: [
      {
        type: "p",
        text: "Registration is now open for our next IELTS preparation batch at Greenway Visa Center, Kurunegala. Seats are limited so every student gets individual attention. See the IELTS Preparation page for the next start date and how many seats are left.",
      },
      { type: "h2", text: "What the course covers" },
      {
        type: "ul",
        items: [
          "All four modules — Listening, Reading, Writing and Speaking",
          "Timed practice with real exam-style questions",
          "Full mock exams with marked feedback",
          "One-to-one speaking practice with a trainer",
        ],
      },
      { type: "h2", text: "Class options" },
      {
        type: "p",
        text: "Choose weekday or weekend classes to fit around school, university or work. Ask us about the schedule that suits you best.",
      },
      { type: "h2", text: "How to register" },
      {
        type: "p",
        text: "Call us on 037 7 100 170, message us on WhatsApp (071 637 8320), or send an enquiry through our contact page and choose “IELTS Preparation”. A member of our team will confirm your seat.",
      },
      {
        type: "tip",
        title: "Not sure which test you need?",
        text: "Some courses and visas ask for IELTS Academic, others for General Training. Tell us your plans and we’ll confirm which one applies to you before you register.",
      },
    ],
  },
  {
    slug: "ielts-band-scores-explained",
    title: "IELTS band scores explained: what 6.0, 6.5 and 7.0 really mean",
    excerpt:
      "How IELTS is scored, how your overall band is calculated, and why the score in each module matters as much as your overall result.",
    category: "ielts",
    date: "2026-11-03",
    author: TEAM,
    cover: graduateImage,
    coverPosition: "center 20%",
    body: [
      {
        type: "p",
        text: "IELTS results are reported on a 9-band scale. You receive a score for each of the four modules — Listening, Reading, Writing and Speaking — and an overall band score.",
      },
      { type: "h2", text: "How the overall band is calculated" },
      {
        type: "p",
        text: "Your overall score is the average of the four module scores, rounded to the nearest half or whole band. For example, module scores of 6.5, 6.5, 6.0 and 7.0 average 6.5, so your overall band is 6.5.",
      },
      { type: "h2", text: "What the bands mean" },
      {
        type: "ul",
        items: [
          "Band 9 — Expert user",
          "Band 8 — Very good user",
          "Band 7 — Good user",
          "Band 6 — Competent user",
          "Band 5 — Modest user",
        ],
      },
      { type: "h2", text: "Why module scores matter" },
      {
        type: "p",
        text: "Many universities and visa programmes ask for a minimum overall score and a minimum in every module — for example “6.5 overall with no band below 6.0”. A strong overall score can still fall short if one module is too low, so it pays to prepare evenly.",
      },
      { type: "h2", text: "Academic or General Training?" },
      {
        type: "p",
        text: "IELTS Academic is usually required for university study. IELTS General Training is often used for work, migration and some school or training programmes. Always check which version your course or visa asks for.",
      },
      {
        type: "tip",
        title: "Plan for the result date",
        text: "Most institutions accept IELTS results for a limited time, commonly up to two years. Time your test so the result is still valid when you apply.",
      },
    ],
  },
  {
    slug: "student-visa-documents-checklist",
    title: "Student visa checklist: documents to start gathering early",
    excerpt:
      "Most delays come from missing or late paperwork. These are the documents students are usually asked for. Start collecting them before you apply.",
    category: "study",
    date: "2026-10-27",
    author: TEAM,
    cover: ukImage,
    coverPosition: "center 30%",
    body: [
      {
        type: "p",
        text: "Every country and course has its own requirements, but the same core documents come up again and again. Gathering them early makes your application faster and far less stressful.",
      },
      { type: "h2", text: "Documents most students need" },
      {
        type: "ul",
        items: [
          "A passport that stays valid for your whole course",
          "Your offer or confirmation letter from the institution",
          "Academic certificates and transcripts (O/L, A/L, diploma or degree)",
          "English test results, such as IELTS",
          "Proof of funds for tuition and living costs",
          "Passport-size photos in the required format",
        ],
      },
      { type: "h2", text: "Documents that are often requested" },
      {
        type: "ul",
        items: [
          "A statement of purpose explaining your study plans",
          "Sponsor letters and financial documents if family is supporting you",
          "Work experience letters, if relevant to your course",
          "Medical or police clearance certificates for some countries",
        ],
      },
      { type: "h2", text: "Tips to avoid delays" },
      {
        type: "ol",
        items: [
          "Check that names and dates match exactly across every document",
          "Get certified translations for anything not in English",
          "Keep scanned copies of everything in one folder",
          "Ask us to review your file before you submit",
        ],
      },
      {
        type: "tip",
        title: "Free document check",
        text: "Bring your documents to a free consultation and we’ll tell you what’s missing for your chosen country and course.",
      },
    ],
  },
  {
    slug: "how-to-choose-a-study-destination",
    title: "How to choose your study destination: 6 questions to ask",
    excerpt:
      "Japan, South Korea, the UK, Canada? The right country depends on your goals, budget and timeline. Start with these six questions.",
    category: "study",
    date: "2026-10-20",
    author: TEAM,
    cover: japanImage,
    coverPosition: "center 38%",
    body: [
      {
        type: "p",
        text: "Choosing where to study is one of the biggest decisions in your journey. There’s no single “best” country — only the best fit for you. These questions help narrow it down.",
      },
      { type: "h2", text: "1. What do you want to study?" },
      {
        type: "p",
        text: "Some countries are known for particular fields or course formats, such as shorter master’s programmes or strong technical and engineering options. Start with the course, then look at where it’s taught well.",
      },
      { type: "h2", text: "2. What is your total budget?" },
      {
        type: "p",
        text: "Look at tuition and living costs together. A lower tuition fee can be outweighed by higher rent or longer course length.",
      },
      { type: "h2", text: "3. Do you need to work while studying?" },
      {
        type: "p",
        text: "Work rights for students differ between countries and can change. Check the current rules before you decide.",
      },
      { type: "h2", text: "4. What are your plans after graduation?" },
      {
        type: "p",
        text: "If you hope to gain work experience or settle abroad later, compare post-study options as well as the course itself.",
      },
      { type: "h2", text: "5. Which language do you want to study in?" },
      {
        type: "p",
        text: "Most of our destinations teach in English, while Japan also offers language-school pathways. Your English test results will shape your options.",
      },
      { type: "h2", text: "6. When do you want to start?" },
      {
        type: "p",
        text: "Intakes and application deadlines vary. Starting early gives you more choice of courses and scholarships.",
      },
      {
        type: "tip",
        title: "Compare with a consultant",
        text: "Use our free eligibility check, then talk to a consultant to compare two or three countries side by side.",
      },
    ],
  },
  {
    slug: "visa-interview-preparation-tips",
    title: "Preparing for a visa interview: practical tips that help",
    excerpt:
      "Some visas include an interview. Clear, honest and consistent answers make the biggest difference. Here’s how to prepare.",
    category: "visas",
    date: "2026-10-13",
    author: TEAM,
    cover: canadaImage,
    coverPosition: "center 25%",
    body: [
      {
        type: "p",
        text: "Not every visa application includes an interview, but when one is required it’s your chance to show your plans are genuine and well thought out.",
      },
      { type: "h2", text: "Know your application" },
      {
        type: "p",
        text: "Be ready to explain your course, your institution, why you chose that country and how you will pay for your studies. Your answers should match what’s in your documents.",
      },
      { type: "h2", text: "Common topics" },
      {
        type: "ul",
        items: [
          "Why this course and this institution?",
          "How does the course fit your past studies or work?",
          "Who is funding your studies, and how?",
          "What are your plans after you finish?",
        ],
      },
      { type: "h2", text: "On the day" },
      {
        type: "ol",
        items: [
          "Arrive early with your documents organised",
          "Dress neatly and comfortably",
          "Listen carefully and answer the question asked",
          "Be honest — if you don’t know something, say so",
        ],
      },
      {
        type: "tip",
        title: "Practise out loud",
        text: "Our mock interview sessions help you practise real questions and get feedback before the day.",
      },
    ],
  },
  {
    slug: "visitor-visa-application-guide",
    title: "Visiting family abroad: preparing a visitor visa application",
    excerpt:
      "Planning to see family overseas? A clear purpose, a solid invitation and good financial documents make a visitor application stronger.",
    category: "visas",
    date: "2026-10-06",
    author: TEAM,
    cover: newZealandImage,
    coverPosition: "65% center",
    body: [
      {
        type: "p",
        text: "Visitor visas let you travel for a holiday or to see family and friends. Requirements differ by country, but strong applications usually have the same building blocks.",
      },
      { type: "h2", text: "Show the purpose of your visit" },
      {
        type: "p",
        text: "Explain why you are travelling, how long you will stay and where you will stay. An invitation letter from family can help.",
      },
      { type: "h2", text: "Show you can support your trip" },
      {
        type: "p",
        text: "Bank statements, employment letters or business documents help show you can pay for your travel and stay.",
      },
      { type: "h2", text: "Show your ties at home" },
      {
        type: "p",
        text: "Evidence of your job, studies, property or family responsibilities in Sri Lanka helps show you plan to return.",
      },
      {
        type: "tip",
        title: "Apply in good time",
        text: "Processing times vary and can be longer in busy seasons. Talk to us a few months before you plan to travel.",
      },
    ],
  },
  {
    slug: "finding-study-abroad-scholarships",
    title: "Finding scholarships: where to look and how to apply",
    excerpt:
      "Scholarships can make studying abroad far more affordable. Here’s where to find them and how to make your application stand out.",
    category: "study",
    date: "2026-09-29",
    author: TEAM,
    cover: irelandImage,
    body: [
      {
        type: "p",
        text: "Many students assume scholarships are only for top results, but there are awards for different subjects, backgrounds and achievements. The key is starting early.",
      },
      { type: "h2", text: "Where to look" },
      {
        type: "ul",
        items: [
          "Your chosen university’s own scholarships page",
          "Government-funded scholarship programmes",
          "Awards for specific subjects or regions",
          "Fee discounts offered at the time of your offer",
        ],
      },
      { type: "h2", text: "What makes an application strong" },
      {
        type: "ol",
        items: [
          "Read the criteria carefully and answer every part",
          "Give specific examples of your achievements",
          "Explain how the course fits your future goals",
          "Ask a teacher or employer for a strong reference early",
        ],
      },
      {
        type: "tip",
        title: "Match before you apply",
        text: "We help students find scholarships that fit their profile, so time goes into the applications with the best chance.",
      },
    ],
  },
];

export function getAllPosts(category?: string): Post[] {
  return [...posts]
    .filter((p) => !category || p.category === category)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): Post | undefined {
  return posts.find((p) => p.slug === slug);
}

export function getRelatedPosts(post: Post, count = 3): Post[] {
  const others = getAllPosts().filter((p) => p.slug !== post.slug);
  const same = others.filter((p) => p.category === post.category);
  return [...same, ...others.filter((p) => p.category !== post.category)].slice(
    0,
    count,
  );
}

export function categoryLabel(slug: CategorySlug): string {
  return categories.find((c) => c.slug === slug)?.label ?? slug;
}

export function readMinutes(post: Post): number {
  const text = post.body
    .map((b) =>
      b.type === "ul" || b.type === "ol"
        ? b.items.join(" ")
        : b.type === "tip"
          ? `${b.title} ${b.text}`
          : b.text,
    )
    .join(" ");
  return Math.max(1, Math.ceil(text.split(/\s+/).length / 200));
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}
