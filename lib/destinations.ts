import { destinations, type Destination } from "@/lib/site";

/*
 * Destination page content (/destinations/[slug]). General guidance only — requirements
 * change, so keep fees, thresholds and visa rules out and point visitors to a consultant.
 */

type Highlight = { title: string; desc: string };

export type DestinationDetail = {
  intro: string;
  /** Why study here (destinations with student visas) */
  study?: Highlight[];
  /** Why visit here (destinations with tourist visas) */
  travel?: Highlight[];
  /** Service slugs most relevant to this destination */
  services: string[];
  /** Destination-specific point to add to the "things to check" list */
  note?: string;
};

const STUDY = ["student-visa", "support-services", "visitor-visa"];
const TRAVEL = ["tourist-visa"];

const details: Record<string, DestinationDetail> = {
  /* ---------- Study and travel ---------- */
  japan: {
    intro:
      "Japan combines respected universities and a well-established language-school route with some of Asia’s most memorable holidays — from Tokyo and Kyoto to Mt Fuji in every season.",
    study: [
      { title: "Language school pathway", desc: "Start with Japanese language study, then move on to college or university." },
      { title: "Universities and colleges", desc: "Degree programmes and practical, career-focused vocational colleges." },
      { title: "Technology and engineering", desc: "A strong choice for technical and engineering fields." },
      { title: "Safe, modern cities", desc: "Excellent public transport and a high quality of life." },
    ],
    travel: [
      { title: "Cherry blossom and autumn", desc: "Spring blossoms and autumn colours are the most popular times to visit." },
      { title: "Tokyo, Kyoto and Osaka", desc: "Modern cities, temples and famous food in one trip." },
      { title: "Mt Fuji and hot springs", desc: "Scenic day trips and traditional inns." },
      { title: "Fast, easy travel", desc: "Bullet trains connect the main cities in a few hours." },
    ],
    services: ["student-visa", "tourist-visa", "support-services", "visitor-visa"],
    note: "Your Japanese language level, as many programmes ask for it",
  },
  "south-korea": {
    intro:
      "South Korea offers modern universities, Korean language programmes and lively cities — a popular choice for study, and for holidays inspired by K-culture, food and shopping.",
    study: [
      { title: "Korean language programmes", desc: "University-run language courses, often a first step before a degree." },
      { title: "Universities", desc: "Degree and postgraduate programmes, including some taught in English." },
      { title: "Technology and business", desc: "Strong links with global technology and manufacturing companies." },
      { title: "Safe, connected cities", desc: "Excellent public transport and a high standard of living." },
    ],
    travel: [
      { title: "Seoul", desc: "Palaces, markets, shopping streets and K-culture hotspots." },
      { title: "Jeju Island", desc: "Beaches, volcanic landscapes and relaxed island life." },
      { title: "Busan", desc: "Coastal city with beaches, temples and seafood markets." },
      { title: "Four seasons", desc: "Spring blossoms, summer festivals, autumn leaves and winter snow." },
    ],
    services: ["student-visa", "tourist-visa", "support-services", "visitor-visa"],
    note: "Korean language requirements for Korean-taught programmes",
  },

  /* ---------- Study ---------- */
  "united-kingdom": {
    intro: "The UK is home to historic universities and many one-year master’s programmes, helping students graduate sooner with a globally recognised degree.",
    study: [
      { title: "One-year master’s", desc: "Many postgraduate programmes take a single year." },
      { title: "Globally recognised degrees", desc: "Qualifications valued by employers worldwide." },
      { title: "Wide choice of subjects", desc: "From business and law to engineering and the arts." },
      { title: "English-speaking", desc: "Study and live in English every day." },
    ],
    services: ["student-visa", "ielts-preparation", ...STUDY.slice(1)],
  },
  ireland: {
    intro: "Ireland is an English-speaking hub for technology and pharmaceutical companies, with universities that have strong links to industry.",
    study: [
      { title: "Tech and pharma links", desc: "Many global companies have European offices in Ireland." },
      { title: "English-speaking", desc: "Study and live in an English-speaking country in Europe." },
      { title: "Industry-connected universities", desc: "Programmes shaped with employers in mind." },
      { title: "Friendly culture", desc: "Known for a warm welcome for international students." },
    ],
    services: ["student-visa", "ielts-preparation", ...STUDY.slice(1)],
  },
  austria: {
    intro: "Austria offers respected public universities and specialist colleges in the heart of Europe, with a growing number of programmes taught in English and a high quality of life.",
    study: [
      { title: "Public universities", desc: "Well-regarded universities with a long academic tradition." },
      { title: "Universities of applied sciences", desc: "Practical, career-focused programmes with industry links." },
      { title: "English-taught options", desc: "A growing range of master’s programmes in English." },
      { title: "Central location", desc: "Vienna and other cities are well connected across Europe." },
    ],
    services: STUDY,
    note: "German language requirements for German-taught programmes",
  },
  canada: {
    intro: "Canada attracts students with respected colleges and universities, practical programmes and welcoming, multicultural cities.",
    study: [
      { title: "Colleges and universities", desc: "Diplomas, degrees and postgraduate certificates." },
      { title: "Co-op and practical learning", desc: "Many programmes include work placements." },
      { title: "Multicultural communities", desc: "Welcoming cities with diverse populations." },
      { title: "After graduation", desc: "Ask us about the current options after graduation — rules change, so we’ll check the latest position." },
    ],
    services: ["student-visa", "ielts-preparation", ...STUDY.slice(1)],
  },
  sweden: {
    intro: "Sweden is known for innovation, sustainability and a collaborative teaching style, with many programmes taught in English.",
    study: [
      { title: "Innovation-led programmes", desc: "Strong links between universities, research and industry." },
      { title: "English-taught master’s", desc: "A wide range of postgraduate programmes in English." },
      { title: "Sustainability focus", desc: "Leading programmes in environment, energy and design." },
      { title: "High quality of life", desc: "Safe cities and a healthy work–life balance." },
    ],
    services: STUDY,
  },

  /* ---------- Travel ---------- */
  dubai: {
    intro: "Dubai is one of the easiest and most popular holidays from Sri Lanka — a short flight to shopping festivals, desert safaris, theme parks and record-breaking skylines.",
    travel: [
      { title: "Shopping and festivals", desc: "Huge malls, gold and spice souks, and seasonal shopping festivals." },
      { title: "Desert safari", desc: "Dune drives, camel rides and evening desert camps." },
      { title: "Iconic sights", desc: "Burj Khalifa, Dubai Marina, the Dubai Frame and more." },
      { title: "Family-friendly", desc: "Theme parks, water parks and beaches for all ages." },
    ],
    services: TRAVEL,
  },
  malaysia: {
    intro: "Malaysia mixes modern Kuala Lumpur with tropical islands, highlands and some of Asia’s best street food — all a short flight from Colombo.",
    travel: [
      { title: "Kuala Lumpur", desc: "Petronas Towers, Batu Caves, shopping and food streets." },
      { title: "Islands and beaches", desc: "Langkawi, Penang and other island getaways." },
      { title: "Cool highlands", desc: "Genting and Cameron Highlands for a break from the heat." },
      { title: "Great for families", desc: "Theme parks, aquariums and easy, affordable travel." },
    ],
    services: TRAVEL,
  },
  india: {
    intro: "India is close to home and endlessly varied — pilgrimages, historic monuments, hill stations and visits to friends and relatives.",
    travel: [
      { title: "Pilgrimages", desc: "Buddhist and Hindu pilgrim sites, including Bodh Gaya and Varanasi." },
      { title: "Heritage", desc: "The Taj Mahal, Rajasthan’s forts and palaces, and more." },
      { title: "Hill stations and nature", desc: "Kerala backwaters, Kashmir, Goa and the Himalayas." },
      { title: "Shopping and medical trips", desc: "Popular for shopping, weddings and planned medical visits." },
    ],
    services: TRAVEL,
  },
  vietnam: {
    intro: "Vietnam is a rising favourite for Sri Lankan travellers, with dramatic bays, historic cities, mountain towns and wonderful food.",
    travel: [
      { title: "Ha Long Bay", desc: "Overnight cruises among limestone islands." },
      { title: "Hanoi and Ho Chi Minh City", desc: "Busy old quarters, markets and history." },
      { title: "Hoi An and Da Nang", desc: "Lantern-lit old town, beaches and the Golden Bridge." },
      { title: "Food culture", desc: "Pho, street food tours and cooking classes." },
    ],
    services: TRAVEL,
  },
  china: {
    intro: "China combines ancient wonders with some of the world’s biggest cities and trade fairs — ideal for sightseeing, business trips or both.",
    travel: [
      { title: "The Great Wall", desc: "Day trips from Beijing to restored and wild sections." },
      { title: "Modern cities", desc: "Shanghai, Beijing and Shenzhen skylines and shopping." },
      { title: "Trade fairs", desc: "Popular with business owners, such as the Canton Fair in Guangzhou." },
      { title: "Natural scenery", desc: "Guilin’s karst hills, Zhangjiajie and more." },
    ],
    services: TRAVEL,
    note: "Business invitation documents if your trip includes a trade fair",
  },
  thailand: {
    intro: "Thailand is a classic holiday for couples, families and friends — beaches, temples, night markets and great value, a short flight away.",
    travel: [
      { title: "Bangkok", desc: "Grand Palace, temples, river boats and shopping malls." },
      { title: "Beaches and islands", desc: "Phuket, Krabi, Pattaya and the islands." },
      { title: "Chiang Mai", desc: "Mountain temples, elephant sanctuaries and night bazaars." },
      { title: "Buddhist heritage", desc: "Temples and pilgrimage sites across the country." },
    ],
    services: TRAVEL,
  },
  turkey: {
    intro: "Turkey bridges Europe and Asia, with Istanbul’s mosques and bazaars, Cappadocia’s hot-air balloons and a beautiful Mediterranean coast.",
    travel: [
      { title: "Istanbul", desc: "Hagia Sophia, the Blue Mosque, the Grand Bazaar and Bosphorus cruises." },
      { title: "Cappadocia", desc: "Hot-air balloon rides over fairy chimneys and cave hotels." },
      { title: "Pamukkale and Ephesus", desc: "White travertine terraces and ancient ruins." },
      { title: "Mediterranean coast", desc: "Antalya and the Turquoise Coast for beach holidays." },
    ],
    services: TRAVEL,
  },
  egypt: {
    intro: "Egypt is a once-in-a-lifetime trip — the Pyramids of Giza, Nile cruises between Luxor and Aswan, and Red Sea beaches.",
    travel: [
      { title: "Pyramids and Sphinx", desc: "Giza and the Grand Egyptian Museum in Cairo." },
      { title: "Nile cruises", desc: "Temples of Luxor, the Valley of the Kings and Aswan." },
      { title: "Red Sea", desc: "Snorkelling and resorts in Hurghada and Sharm El Sheikh." },
      { title: "History everywhere", desc: "Thousands of years of history in one journey." },
    ],
    services: TRAVEL,
  },
  philippines: {
    intro: "The Philippines is made for island lovers, with white-sand beaches, clear water for diving and friendly, English-speaking hosts.",
    travel: [
      { title: "Island hopping", desc: "Palawan, El Nido and Coron’s lagoons and beaches." },
      { title: "Boracay and Cebu", desc: "Famous beaches, resorts and water sports." },
      { title: "Diving and snorkelling", desc: "Some of the best coral reefs in Asia." },
      { title: "English widely spoken", desc: "Easy to get around and ask for help." },
    ],
    services: TRAVEL,
  },
};

export const studyChecks = [
  "Entry requirements for your chosen course",
  "English test scores (or other language requirements)",
  "Proof of funds for tuition and living costs",
  "Intake dates and application deadlines",
  "Current rules on working while studying and after graduation",
];

export const travelChecks = [
  "Passport validity for your travel dates",
  "Which visa you need, and how long it takes",
  "Bank statements and employment or business documents",
  "Your travel dates, bookings and where you will stay",
  "Travel insurance and arrival requirements",
];

export type DestinationPage = Destination & DestinationDetail;

export function getDestination(slug: string): DestinationPage | undefined {
  const base = destinations.find((d) => d.slug === slug);
  const detail = details[slug];
  return base && detail ? { ...base, ...detail } : undefined;
}

/** "Study in Japan", "Travel to Dubai (UAE)", "Study and travel in South Korea" */
export function destinationTitle(d: Destination): string {
  const study = d.visas.includes("student");
  const travel = d.visas.includes("tourist");
  if (study && travel) return `Study and travel in ${d.name}`;
  return study ? `Study in ${d.name}` : `Travel to ${d.name}`;
}
