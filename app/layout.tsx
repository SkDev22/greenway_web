import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter, Noto_Sans_Sinhala, Noto_Sans_Tamil } from "next/font/google";
import { MotionProvider } from "@/components/motion/motion";
import { SiteDataProvider } from "@/components/site/site-data";
import { isDemo } from "@/lib/demo";
import { getContact } from "@/lib/settings";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-bricolage",
  display: "swap",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// preload: false — otherwise every (English) page downloads both fonts up front. Without the preload,
// the browser fetches them only when Sinhala or Tamil characters actually appear (unicode-range).
const notoSi = Noto_Sans_Sinhala({ subsets: ["sinhala"], weight: ["400", "500", "600"], variable: "--font-noto-si", display: "swap", preload: false });
const notoTa = Noto_Sans_Tamil({ subsets: ["tamil"], weight: ["400", "500", "600"], variable: "--font-noto-ta", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Demo copy (docs/DEMO-DEPLOYMENT.md): keep it out of search engines
  ...(isDemo() && { robots: { index: false, follow: false } }),
  title: {
    default: "Greenway Visa Center — Visa consultants in Kurunegala",
    template: "%s — Greenway Visa Center",
  },
  description:
    "Student, tourist and visitor visa guidance in Kurunegala. Free consultations, IELTS preparation, 7 study destinations and tourist visas for 11 countries.",
};

export const viewport: Viewport = {
  themeColor: "#0B3B2C",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${bricolage.variable} ${inter.variable} ${notoSi.variable} ${notoTa.variable}`}>
      <body className="min-h-dvh antialiased">
        {isDemo() && (
          <p className="bg-ink px-4 py-1.5 text-center text-xs font-semibold text-white">
            Demo site for review. Not for real enquiries.
          </p>
        )}
        <SiteDataProvider contact={await getContact()}>
          <MotionProvider>{children}</MotionProvider>
        </SiteDataProvider>
      </body>
    </html>
  );
}
