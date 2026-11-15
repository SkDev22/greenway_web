import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { QuickContact } from "@/components/site/quick-contact";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a
        href="#main"
        className="absolute -top-16 left-4 z-100 rounded-md bg-deep px-4 py-3 font-semibold text-white focus:top-3 focus:text-white"
      >
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <QuickContact />
    </>
  );
}
