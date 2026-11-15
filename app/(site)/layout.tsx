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
      {/* overflow-x-clip: never let anything (e.g. a card waiting to slide in from the right) widen the page
          on phones. Unlike `hidden`, `clip` doesn't create a scroll container, so sticky elements keep working. */}
      <main id="main" className="overflow-x-clip">{children}</main>
      <Footer />
      <QuickContact />
    </>
  );
}
