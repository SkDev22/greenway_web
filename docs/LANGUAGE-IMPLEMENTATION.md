# Language implementation guide: English, Sinhala and Tamil

**Project:** Greenway Visa Center website (Next.js 16 · React 19 · Tailwind CSS v4)
**Goal:** offer the public website in **English (EN)**, **Sinhala (සිංහල)** and **Tamil (தமிழ்)**.
**Status:** planned. The language switcher has been removed from the site until the translations are ready.

This guide is for two groups:

- **Greenway staff and translators:** read [1. How it works](#1-how-it-works-in-plain-terms), [2. Decisions to make](#2-decisions-to-make-before-starting) and [9. Translation workflow](#9-translation-workflow-for-translators-and-reviewers).
- **Developers:** read the whole guide. The step-by-step build is in [5. Implementation steps](#5-implementation-steps).

---

## Contents

1. [How it works, in plain terms](#1-how-it-works-in-plain-terms)
2. [Decisions to make before starting](#2-decisions-to-make-before-starting)
3. [Current state of the code](#3-current-state-of-the-code)
4. [Architecture](#4-architecture)
5. [Implementation steps](#5-implementation-steps)
6. [The language switcher](#6-the-language-switcher)
7. [Sinhala and Tamil typography](#7-sinhala-and-tamil-typography)
8. [SEO for multiple languages](#8-seo-for-multiple-languages)
9. [Translation workflow, for translators and reviewers](#9-translation-workflow-for-translators-and-reviewers)
10. [Testing checklist](#10-testing-checklist)
11. [Phases and effort](#11-phases-and-effort)
12. [Content inventory](#12-content-inventory)
13. [FAQ](#13-faq)

---

## 1. How it works, in plain terms

Each language gets **its own web address**, and every piece of text on the site comes from **a translation file**, one file per language.

```
greenwayvisacenter.lk/            → English (default, no prefix)
greenwayvisacenter.lk/si          → Sinhala
greenwayvisacenter.lk/ta          → Tamil

greenwayvisacenter.lk/about       → About page in English
greenwayvisacenter.lk/si/about    → the same page in Sinhala
greenwayvisacenter.lk/ta/about    → the same page in Tamil
```

```
messages/en.json   "title": "Your Visa Journey Starts Here"
messages/si.json   "title": "ඔබේ වීසා ගමන මෙතැනින් ආරම්භ වේ"
messages/ta.json   "title": "உங்கள் விசா பயணம் இங்கே தொடங்குகிறது"
```

- The page code asks for a phrase by its name (for example `hero.title`), and the website shows it in the visitor's language.
- **Translators only edit the translation files.** They never touch the page code.
- The **EN / සිං / தமிழ்** switcher in the header takes the visitor to the same page in the other language and remembers the choice.
- If a Sinhala or Tamil phrase isn't translated yet, the **English text shows instead**, so nothing appears blank or broken.

> The sample Sinhala and Tamil lines above come from the design file and still need review by a native speaker.

### Is it difficult?

| Part | Difficulty | Who does it |
|---|---|---|
| Technical setup (language routing, switcher, fonts, SEO) | Moderate | Developer |
| Moving every piece of English text into `en.json` | Large but routine | Developer |
| **Writing accurate Sinhala and Tamil text** | **The main effort** | Native-speaking translator or Greenway staff |
| Checking every page in all three languages | Moderate | Greenway staff and developer |

The code is the predictable part. Most of the time goes into translation quality: visa wording must be accurate and natural, so **machine translation alone is not acceptable for publishing**.

---

## 2. Decisions to make before starting

Agree on these before development starts. Write the answers into this section.

| # | Decision | Options | Recommendation |
|---|---|---|---|
| 1 | Languages | EN + SI + TA, or EN + SI first | Start with all three if translators are available, otherwise launch SI first and add TA later |
| 2 | URL style | `/si/about` (prefix) or a separate domain | **Prefix**, with English at the root (no `/en`) |
| 3 | Default language | English, or detect from the browser | **English.** Remember the visitor's choice in a cookie. |
| 4 | Pages to translate | All public pages, or start with Home and Contact | All public pages: Home, About, Contact, Eligibility, Blog list |
| 5 | Blog articles | Translate every article, some, or keep them English only | Keep English at first. Translate the most-read articles later. |
| 6 | Admin console (`/admin`) | Translate, or keep English | **Keep English** (staff only) |
| 7 | Who translates? | Greenway staff, a professional translator, or a reviewed machine draft | **Draft + review**: a developer drafts, a native speaker at Greenway corrects |
| 8 | Terms kept in English | IELTS, PTE, PR, visa names, country names | See the glossary in [section 9](#91-glossary-agree-on-these-terms-first) |
| 9 | Address and contact details | Translate the address, or keep it in English | Show the address in the page language; keep phone, email and WhatsApp the same |
| 10 | Email and WhatsApp replies | Should staff reply in the language the enquiry came in? | Yes. Enquiries will record the visitor's language (see [step 5.10](#510-forms-and-server-actions)). |

---

## 3. Current state of the code

Already in place:

- **Fonts:** Noto Sans Sinhala and Noto Sans Tamil are loaded in `app/layout.tsx` through `next/font`, exposed as the CSS variables `--font-noto-si` and `--font-noto-ta`, with the Tailwind utilities `font-si` and `font-ta`. They're loaded with `preload: false`, so browsers download them only when Sinhala or Tamil characters appear on the page (`unicode-range`), and they cost nothing on English pages. Keep `preload: false`: without it, every page downloads both fonts up front. When the Sinhala and Tamil pages launch, you can preload each font on its own language's pages only.
- **Form messages are already codes:** server actions return codes such as `phoneInvalid`, and `lib/form-messages.ts` turns them into English text. Only that one file needs translating for form errors (see [step 5.10](#510-forms-and-server-actions)). Enquiries already have a `locale` column.
- **Centralised content:** most of the site's text lives in a few data files, which makes extraction easier:
  - `lib/site.ts`: navigation, services, destinations, steps, FAQs, contact details
  - `lib/blog.ts`: blog articles and categories
- **Design system rules for multilingual text:** from the design file's "Multilingual" panel:
  - Sinhala headings need about **+10% line-height**
  - Tamil text should be about **8% smaller**
  - **buttons size to their content, never a fixed width**, so longer Tamil labels fit

Removed for now:

- **The switcher in the header and mobile menu.** The design for it is still in the design file (board *"States: mega menu, mobile sheet…"*, section C) and in [section 6](#6-the-language-switcher) of this guide.

Still hard-coded in English (needs extraction):

- Text written directly inside the page and component files (`app/(site)/**/page.tsx`, `components/**`)
- The English strings in `lib/form-messages.ts`
- Page titles and descriptions (`metadata` in each page)
- Interface text around the eligibility check (`components/eligibility/eligibility-flow.tsx`) and the popup and banner (`components/promotions/*`)

**Content edited in the staff console is not covered by translation files.** These live in the database, and staff edit them in English: the eligibility questions and results (Admin → Eligibility check), popups and banners (Promotions), FAQs, testimonials and team (Website content), the opening-hours note and closure messages (Site settings), and IELTS batch names and schedules. `messages/*.json` can't hold them. Before launching Sinhala or Tamil, decide for each one:

| Option | How | Good for |
|---|---|---|
| Per-language fields | Store `{ en, si, ta }` for each text field (JSON columns already make this possible), add language tabs to the console forms, and fall back to English when a translation is empty | FAQs, popups, banners, closure messages, eligibility questions and results |
| Keep English | Show the English text on every language | Testimonials (people's own words), batch names |

The eligibility check needs extra care: answers and results are matched by ID, not by text, so translating the labels doesn't change the rules. Only the visible text needs a version for each language.

**`proxy.ts` already exists** (it redirects signed-out visitors away from `/admin`). The next-intl proxy in [step 5.6](#56-language-detection-and-redirects-proxyts) has to be merged into it: run the admin check for `/admin/*` paths and next-intl for everything else, in one `proxy` function.

---

## 4. Architecture

### 4.1 Library

Use **[next-intl](https://next-intl.dev)**. It's the most widely used translation library for the Next.js App Router. It works with server components, client components, server actions, metadata and static rendering.

### 4.2 Target folder structure

```
app/
├─ [locale]/                    ← every public page moves under here
│  ├─ layout.tsx                ← <html lang={locale}>, fonts, providers (becomes a root layout)
│  ├─ (site)/
│  │  ├─ layout.tsx             ← header, footer, quick contact (unchanged)
│  │  ├─ template.tsx
│  │  ├─ page.tsx               ← Home
│  │  ├─ about/page.tsx
│  │  ├─ blog/page.tsx
│  │  ├─ blog/[slug]/page.tsx
│  │  └─ contact/page.tsx
│  ├─ eligibility/page.tsx
│  └─ not-found.tsx
├─ admin/                       ← stays outside [locale], English only
│  └─ layout.tsx                ← becomes its own root layout with <html lang="en">
├─ actions.ts
└─ globals.css
i18n/
├─ routing.ts                   ← list of languages and URL rules
├─ navigation.ts                ← language-aware Link, useRouter, usePathname
└─ request.ts                   ← loads the right translation file for each request
messages/
├─ en.json                      ← source text (English)
├─ si.json                      ← Sinhala
└─ ta.json                      ← Tamil
proxy.ts                        ← language detection and redirects (named middleware.ts before Next.js 16)
```

`app/layout.tsx` (today's root layout) is replaced by `app/[locale]/layout.tsx` and `app/admin/layout.tsx`, which become two separate root layouts. Next.js supports this when there is no top-level `app/layout.tsx`.

### 4.3 Request flow

```
Visitor opens /si/about
   │
   ▼
proxy.ts ── checks the language prefix, sets the NEXT_LOCALE cookie
   │
   ▼
app/[locale]/layout.tsx ── locale = "si" → <html lang="si">, loads messages/si.json
   │
   ▼
Page components call t("about.hero.title") → Sinhala text (falls back to English if missing)
```

---

## 5. Implementation steps

Each step can be done and checked on its own. Run `npm run typecheck` and `npm run build` after each one.

### 5.1 Install

```bash
npm install next-intl
```

### 5.2 Define the languages: `i18n/routing.ts`

```ts
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "si", "ta"],
  defaultLocale: "en",
  // English stays at "/", Sinhala at "/si", Tamil at "/ta"
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];
```

To launch with English and Sinhala only, use `locales: ["en", "si"]` and add `"ta"` later.

### 5.3 Language-aware navigation: `i18n/navigation.ts`

```ts
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Use these instead of next/link and next/navigation in public pages
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
```

Then, in every public component, replace `import Link from "next/link"` with `import { Link } from "@/i18n/navigation"`. Links then keep the visitor's language automatically.

### 5.4 Load translations per request: `i18n/request.ts`

This merges the chosen language over English, so **any missing translation falls back to English** instead of showing a key name.

```ts
import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

type Messages = Record<string, unknown>;

function deepMerge(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const [key, value] of Object.entries(override)) {
    out[key] =
      value && typeof value === "object" && !Array.isArray(value) && typeof base[key] === "object"
        ? deepMerge(base[key] as Messages, value as Messages)
        : value;
  }
  return out;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  const english = (await import("../messages/en.json")).default as Messages;
  const messages =
    locale === "en" ? english : deepMerge(english, (await import(`../messages/${locale}.json`)).default as Messages);

  return { locale, messages, timeZone: "Asia/Colombo" };
});
```

### 5.5 Register the plugin: `next.config.ts`

```ts
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin(); // finds i18n/request.ts

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default withNextIntl(nextConfig);
```

### 5.6 Language detection and redirects: `proxy.ts`

```ts
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Run on every page except the admin console, API routes, Next.js internals and files with an extension
  matcher: ["/((?!admin|api|_next|_vercel|.*\\..*).*)"],
};
```

> In Next.js 16 this file is called `proxy.ts`. Earlier versions call it `middleware.ts`.

### 5.7 Move the pages under `[locale]`

1. Create `app/[locale]/` and move `app/(site)/` and `app/eligibility/` into it. `app/admin/` stays where it is.
2. Move the contents of `app/layout.tsx` into **`app/[locale]/layout.tsx`** and adapt it as below, then delete `app/layout.tsx`.

```tsx
// app/[locale]/layout.tsx
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { MotionProvider } from "@/components/motion/motion";
// …same next/font imports as today (Bricolage, Inter, Noto Sans Sinhala, Noto Sans Tamil)
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL("https://greenwayvisacenter.lk"),
    title: { default: t("title"), template: `%s — ${t("siteName")}` },
    description: t("description"),
  };
}

export const viewport: Viewport = { themeColor: "#0B3B2C" };

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale); // keeps pages statically rendered

  return (
    <html lang={locale} data-scroll-behavior="smooth" className={/* same font variables as today */ ""}>
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider>
          <MotionProvider>{children}</MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

3. Turn **`app/admin/layout.tsx`** into its own root layout. Wrap its current content in `<html lang="en"><body>…</body></html>` and add `import "../globals.css"` plus the fonts.
4. In **every page and layout under `[locale]`**, read the locale and call `setRequestLocale(locale)` at the top. This keeps the pages static and fast:

```tsx
export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // …
}
```

5. **Blog articles:** `generateStaticParams` in `blog/[slug]/page.tsx` must return every language × article combination:

```ts
export function generateStaticParams() {
  return routing.locales.flatMap((locale) => getAllPosts(locale).map((p) => ({ locale, slug: p.slug })));
}
```

### 5.8 Create the translation files

Split the text into **namespaces**, one per page or component, so translators can work section by section.

```jsonc
// messages/en.json (excerpt)
{
  "meta": {
    "siteName": "Greenway Visa Center",
    "title": "Greenway Visa Center — Visa consultants in Kurunegala",
    "description": "Student, guardian, schooling, visitor and PR visa guidance in Kurunegala. Free consultations, IELTS preparation and 8 study destinations."
  },
  "nav": {
    "home": "Home",
    "services": "Services",
    "destinations": "Destinations",
    "ielts": "IELTS",
    "about": "About",
    "blog": "Blog",
    "contact": "Contact",
    "bookConsultation": "Book Free Consultation",
    "openMenu": "Open menu",
    "closeMenu": "Close menu"
  },
  "home": {
    "hero": {
      "kicker": "Visa consultants in Kurunegala",
      "title": "Your Visa Journey Starts Here",
      "lead": "Simplifying complex visa processes with expert consultation and trusted guidance.",
      "ctaBook": "Book Free Consultation",
      "ctaEligibility": "Check Your Eligibility",
      "freeCard": "Free consultations, always",
      "freeCardSub": "In office or online · Mon–Sat"
    },
    "faq": {
      "title": "Frequently asked questions",
      "items": {
        "free": {
          "q": "Are consultations really free?",
          "a": "Yes. Every consultation — in our Kurunegala office or online — is free and carries no obligation, not just the first one."
        }
      }
    }
  },
  "contact": {
    "form": {
      "title": "Send us an enquiry",
      "name": "Full name",
      "phone": "Phone / WhatsApp",
      "submit": "Send enquiry",
      "sending": "Sending…",
      "fixFields": "{count, plural, one {Please fix # field} other {Please fix # fields}} before sending."
    }
  },
  "errors": {
    "nameRequired": "Enter your name",
    "phoneInvalid": "Enter a Sri Lankan number, e.g. 077 123 4567",
    "emailInvalid": "Enter a valid email, e.g. you@example.com",
    "serviceRequired": "Choose a service",
    "consentRequired": "Please agree so we can contact you"
  }
}
```

`si.json` and `ta.json` have **exactly the same keys**, with translated values. Keys that aren't translated yet can be left out, because English fills the gap (see [step 5.4](#54-load-translations-per-request-i18nrequestts)).

**Rules for keys**
- Use **stable, meaningful key names** (`home.hero.title`), never the English sentence as the key.
- Use **objects keyed by id** instead of arrays for lists (FAQs, steps, services), so adding or reordering an item doesn't shift every translation.
- Put variables in ICU format (`{count}`, `{name}`), never by joining strings together, because word order differs between languages.

### 5.9 Use translations in components

**Server components** (most pages):

```tsx
import { getTranslations } from "next-intl/server";

export default async function Hero() {
  const t = await getTranslations("home.hero");
  return <h1>{t("title")}</h1>;
}
```

**Client components** (header, FAQ, eligibility flow, forms):

```tsx
"use client";
import { useTranslations } from "next-intl";

export function Faq() {
  const t = useTranslations("home.faq");
  return <h2>{t("title")}</h2>;
}
```

**Text with formatting:**

```tsx
// "fixFields": "<b>Please fix {count} fields</b> before sending."
t.rich("fixFields", { count: 3, b: (chunks) => <strong>{chunks}</strong> });
```

**Data files (`lib/site.ts`)**: keep the non-text parts in TypeScript (links, icons, images, crop positions), and store a **translation key** instead of the English text:

```ts
// lib/site.ts
export const visaCategories = [
  { id: "student", icon: "graduation" },
  { id: "guardian", icon: "family" },
  // …
] as const;
```

```tsx
// in the component
const t = await getTranslations("home.categories");
visaCategories.map((c) => <h3 key={c.id}>{t(`${c.id}.title`)}</h3>);
```

**Dates and numbers:** use the locale-aware formatter instead of the `formatDate()` helper in `lib/blog.ts`:

```tsx
import { getFormatter } from "next-intl/server";
const format = await getFormatter();
format.dateTime(new Date(post.date), { day: "numeric", month: "short", year: "numeric" });
```

### 5.10 Forms and server actions

**Already done:** the server actions in `app/actions.ts` return **error codes**, and `lib/form-messages.ts` maps them to English. What's left is to move those strings into `messages/*.json` and translate the codes in the form, as below:

```ts
// app/actions.ts: return codes, not sentences
const enquirySchema = z.object({
  name: z.string().trim().min(1, "nameRequired"),
  phone: phoneSchema, // .refine(..., "phoneInvalid")
  // …
});
// errors: { name: "nameRequired", phone: "phoneInvalid" }
```

```tsx
// components/contact/contact-form.tsx
const tErr = useTranslations("errors");
<Field error={errors.name && tErr(errors.name)} />;
```

Also send the visitor's language with every enquiry, so staff can reply in the same language:

```tsx
<input type="hidden" name="locale" value={useLocale()} />
```

Store it with the inquiry in `saveInquiry()` and show it in the admin inbox.

### 5.11 Blog articles per language

Recommended approach: **one article list per language, with English as the fallback.**

```ts
// lib/blog.ts
export function getAllPosts(locale: Locale, category?: string): Post[] {
  const localised = postsByLocale[locale] ?? [];
  // show English articles that haven't been translated yet, marked as English
  const english = postsByLocale.en.filter((p) => !localised.some((l) => l.slug === p.slug));
  return [...localised, ...english.map((p) => ({ ...p, lang: "en" as const }))]
    .filter((p) => !category || p.category === category)
    .sort((a, b) => b.date.localeCompare(a.date));
}
```

- Keep the **same slug** across languages (`/si/blog/ielts-band-scores-explained`), so the language switcher lands on the same article.
- When showing an English article on a Sinhala or Tamil page, add a small "English" badge and `lang="en"` on the article element.
- If articles get numerous, consider moving them to MDX files (`content/blog/si/…`) or a headless CMS. Do this separately, not as part of the language work.

---

## 6. The language switcher

The switcher sends the visitor to **the same page in the other language**, keeping the current path and any query parameters (for example `/contact?service=IELTS%20Preparation`).

```tsx
// components/site/language-switcher.tsx
"use client";

import { useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LANGS: { code: Locale; short: string; long: string; font?: string }[] = [
  { code: "en", short: "EN", long: "English" },
  { code: "si", short: "සිං", long: "සිංහල", font: "font-si" },
  { code: "ta", short: "தமிழ்", long: "தமிழ்", font: "font-ta" },
];

export function LanguageSwitcher({ variant = "pill" }: { variant?: "pill" | "sheet" }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const change = (next: Locale) =>
    startTransition(() => {
      const query = Object.fromEntries(searchParams.entries());
      router.replace({ pathname, query }, { locale: next, scroll: false });
    });

  return (
    <div role="group" aria-label="Language / භාෂාව / மொழி" aria-busy={pending || undefined} className={/* see design */ ""}>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={locale === l.code}
          onClick={() => change(l.code)}
          className={cn(l.font /* + active styles from the design */)}
        >
          {variant === "pill" ? l.short : l.long}
        </button>
      ))}
    </div>
  );
}
```

**Where it goes** (from the design file):

| Place | Look |
|---|---|
| Desktop header, before "Book Free Consultation" | Rounded pill with `EN · සිං · தமிழ்`; the active option is filled deep green with white text |
| Mobile header | Small outlined button showing the current language (`EN`); tapping it opens the menu sheet |
| Mobile menu sheet, under the close button | Three equal buttons `EN · සිංහල · தமிழ்`; the active one is filled gold (`#F2C76B`) with deep-green text |

**Accessibility**
- Each option is labelled **in its own language** and carries a matching `lang` attribute, so screen readers pronounce it correctly.
- Use `aria-pressed` for the selected option. Every button must be at least **44 × 44 px**.
- Never show language only as a flag. Flags represent countries, not languages.

`useSearchParams` requires the switcher to sit inside a `<Suspense>` boundary when it's used on a statically rendered page. Wrap it like this: `<Suspense fallback={null}><LanguageSwitcher /></Suspense>`.

---

## 7. Sinhala and Tamil typography

Bricolage Grotesque (headings) and Inter (body) have **no Sinhala or Tamil letters**. The browser falls back to the Noto fonts, but heading styles were tuned for Latin text. Add these rules to `app/globals.css`:

```css
/* Headings: use Noto for Sinhala/Tamil pages */
html:lang(si) { --font-display: var(--font-noto-si), var(--font-bricolage), sans-serif; }
html:lang(ta) { --font-display: var(--font-noto-ta), var(--font-bricolage), sans-serif; }

/* Body text order: put the page language first */
html:lang(si) body { font-family: var(--font-noto-si), var(--font-inter), sans-serif; }
html:lang(ta) body { font-family: var(--font-noto-ta), var(--font-inter), sans-serif; }

/* Design system: Sinhala needs ~10% more line-height */
html:lang(si) :is(h1, h2, h3, p, li, label) { line-height: 1.55; }

/* Tight letter-spacing and uppercase eyebrow styles are for Latin text only */
html:lang(si) :is(.uppercase, [class*="tracking-"]),
html:lang(ta) :is(.uppercase, [class*="tracking-"]) { letter-spacing: 0; }
```

**Tamil text is longer.** It often runs 30–50% longer than English, and Tamil glyphs are wide. Most sizes in this site are fixed pixel values, so follow the design rule, *"Tamil size −8%"*, **where text overflows**, rather than shrinking everything:

```css
/* Example: shrink only the largest headings on Tamil pages */
html:lang(ta) h1 { font-size: 0.92em; }
```

**Layout rules**
- **Buttons size to their content.** Never give a button a fixed width; let it wrap to two lines if needed.
- Check the hero, the "I want to…" panel, navigation, footer columns and the eligibility options at **390 px wide** in Tamil.
- Allow headings to wrap. Don't use `whitespace-nowrap` on translated text.
- The Noto fonts only need weights 400, 500 and 600, which are already loaded.

---

## 8. SEO for multiple languages

1. **`<html lang>`** is set per language by `app/[locale]/layout.tsx` ([step 5.7](#57-move-the-pages-under-locale)).
2. **`hreflang` alternates.** Every page tells Google about its other language versions:

```ts
// helper: lib/i18n-metadata.ts
import { routing } from "@/i18n/routing";

export function alternates(path: string) {
  const url = (l: string) => (l === routing.defaultLocale ? path : `/${l}${path === "/" ? "" : path}`);
  return {
    canonical: path,
    languages: {
      ...Object.fromEntries(routing.locales.map((l) => [l === "si" ? "si-LK" : l === "ta" ? "ta-LK" : "en", url(l)])),
      "x-default": path,
    },
  };
}

// in a page
export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about.meta" });
  return { title: t("title"), description: t("description"), alternates: alternates("/about") };
}
```

> The `canonical` must point at each language's own URL. For `/si/about`, use `canonical: "/si/about"`. Adjust the helper to take the current locale.

3. **Sitemap.** Add `app/sitemap.ts` listing every page in every language, with `alternates.languages`.
4. **Open Graph.** Set `openGraph.locale` (`en_LK`, `si_LK`, `ta_LK`) on each page.
5. **Translate titles and descriptions too.** They're what people see in Google results.
6. **Google Business Profile.** Add the Sinhala and Tamil site URLs if you create language-specific listings.

---

## 9. Translation workflow, for translators and reviewers

### 9.1 Glossary: agree on these terms first

Fill this in **before** translating, so the same term is always translated the same way.

| English | Keep in English? | Sinhala | Tamil | Notes |
|---|---|---|---|---|
| Greenway Visa Center | ✅ Keep | — | — | Brand name |
| Greenway Group | ✅ Keep | — | — | Brand name |
| IELTS, PTE | ✅ Keep | — | — | Exam names |
| Visa | ☐ | | | |
| Student Visa | ☐ | | | Consider: translated term + "(Student Visa)" the first time |
| Guardian Visa / Schooling Visa / Visitor Visa / Tourist Visa | ☐ | | | |
| PR (Permanent Residency) | ☐ | | | |
| Consultation / Free consultation | ☐ | | | |
| Eligibility check | ☐ | | | |
| Consultant | ☐ | | | |
| Country names (Japan, Australia…) | ☐ | | | Use the commonly used local names |
| O/L, A/L | ✅ Keep | — | — | Commonly used as-is in Sri Lanka |
| Kurunegala, Colombo Road | ☐ | | | Address: decide whether to write it in local script |

### 9.2 Process

```
1. Developer extracts all English text → messages/en.json      (frozen for translation)
2. Developer exports a spreadsheet: key | English | Sinhala | Tamil | Notes
3. (Optional) Developer adds machine-translated drafts, marked "DRAFT"
4. Translator / Greenway staff write or correct each line
5. Second reviewer checks visa wording (accuracy) and tone (natural, polite)
6. Developer imports the sheet → messages/si.json, messages/ta.json
7. Everyone reviews the live preview site page by page (see section 10)
8. Publish
```

A spreadsheet works well for the first round. If translations change often later, consider a translation management tool that syncs with the JSON files (for example Crowdin, Lokalise or Tolgee).

### 9.3 Writing guidelines

- **Accuracy over literal wording.** Translate the meaning. Visa terms must be correct; check with a consultant when unsure.
- **Tone:** warm, respectful and clear, written for students *and parents*. Use the polite form of address.
- **Keep it short.** Button labels and menu items have little space. If a translation is much longer than the English, suggest a shorter version.
- **Don't translate:** anything inside `{curly braces}` (`{count}`, `{name}`), tags such as `<b>…</b>`, phone numbers, email addresses or web addresses.
- **Placeholders in square brackets** such as `[START DATE]` or `[AMOUNT]` are content still to be written. Flag them; don't translate them.
- **Numbers:** use Western digits (0–9), as commonly used on Sri Lankan websites.
- **Legal and disclaimer text** (privacy, "this is general guidance, not legal advice") should be reviewed carefully, ideally by the person responsible for compliance.

### 9.4 Keeping translations in sync later

- When English text changes, the developer marks the changed keys and sends **only those** to translators.
- New features must add their text to `en.json` (never hard-coded). Untranslated keys fall back to English until the translations arrive.
- Optional: add a check (`scripts/check-messages.ts`) that lists keys missing from `si.json` and `ta.json` before each release.

---

## 10. Testing checklist

**Routing**
- [ ] `/`, `/si`, `/ta` load the home page in the right language.
- [ ] Every page works with each prefix: `/si/about`, `/ta/contact`, `/si/blog/<slug>`, `/ta/eligibility`.
- [ ] `/admin/inquiries` still works and stays English.
- [ ] Unknown language prefixes (such as `/fr/about`) return the 404 page.
- [ ] After choosing Sinhala, opening `/` again lands on Sinhala (cookie).

**Switcher**
- [ ] Switching language keeps you on the same page.
- [ ] Switching keeps query parameters (`/contact?service=IELTS%20Preparation`).
- [ ] The switcher works with keyboard only, and screen readers announce each option in its own language.

**Content**
- [ ] No English text remains on Sinhala or Tamil pages, except agreed glossary terms and untranslated blog articles (which are marked).
- [ ] No raw key names appear on screen (for example `home.hero.title`).
- [ ] Page titles and descriptions are translated (check the browser tab).
- [ ] Form errors, success messages and the eligibility results are translated.
- [ ] Dates show in the page language.

**Layout**
- [ ] Every page at 390 px, 768 px, 1024 px and 1440 px wide, in **Tamil** (longest text) and Sinhala.
- [ ] No text is cut off or overflows in buttons, menus, cards, the hero, the IELTS popup or the footer.
- [ ] Headings in Sinhala and Tamil use the Noto fonts (not a system fallback).

**Forms**
- [ ] The contact form and eligibility check submit successfully in every language.
- [ ] The saved enquiry records the visitor's language.

**SEO**
- [ ] Page source contains `<html lang="si">` or `<html lang="ta">`.
- [ ] Each page includes `hreflang` links for EN, SI, TA and `x-default`.
- [ ] `sitemap.xml` lists every language version.

**Build**
- [ ] `npm run typecheck` and `npm run build` pass. All pages still build as static pages.

---

## 11. Phases and effort

| Phase | Work | Who | Rough effort |
|---|---|---|---|
| **0. Decide** | Fill in [section 2](#2-decisions-to-make-before-starting) and the glossary | Greenway | 1–2 meetings |
| **1. Foundation** | Install next-intl, add routing, move pages under `[locale]`, set up both root layouts, add the switcher, typography and SEO | Developer | ~1–2 days |
| **2. Extraction** | Move all English text into `en.json`; convert `lib/site.ts`, forms, metadata and eligibility to translation keys | Developer | ~2–3 days |
| **3. Translation** | Sinhala and Tamil for ~400 interface strings (+ blog articles if chosen) | Translators / Greenway staff | ~1–2 weeks, depending on availability |
| **4. Review and QA** | Page-by-page check in all languages ([section 10](#10-testing-checklist)) and fixes | Greenway + developer | ~2–3 days |
| **5. Launch** | Deploy; submit the sitemap in Google Search Console | Developer | ~½ day |

**Lower-risk rollout:** finish phases 1–2 first and deploy them **with only English enabled** (`locales: ["en"]`). Nothing changes for visitors, but the site is ready. Then enable `"si"` and `"ta"` once their translations are approved.

---

## 12. Content inventory

Approximate number of text items to translate, by area. Counts are estimates based on the current site.

| Namespace | Source files | ~Items |
|---|---|---|
| `meta` | `app/layout.tsx`, page `metadata` | 20 |
| `nav`, `header`, `footer` | `components/site/*` | 45 |
| `home` (hero, paths, categories, destinations, steps, why, IELTS, testimonials, teaser, FAQ, CTA) | `app/(site)/page.tsx`, `components/home/*`, `lib/site.ts` | 130 |
| `promotions` (popup and banner interface text; their content is edited in the console) | `components/promotions/*` | 10 |
| `about` | `app/(site)/about/page.tsx` | 55 |
| `contact` + `errors` | `app/(site)/contact/page.tsx`, `components/contact/*`, `lib/form-messages.ts` | 50 |
| `eligibility` (interface text only; questions and results are console content, see [section 3](#3-current-state-of-the-code)) | `components/eligibility/eligibility-flow.tsx` | 30 |
| `blog` (interface only) | `app/(site)/blog/*`, `components/blog/*` | 25 |
| **Total interface text** | | **~420** |
| Blog articles (optional) | `lib/blog.ts` | 7 articles, ~3,000 words |

---

## 13. FAQ

**Can we use Google Translate instead?**
Automatic browser translation is fine for visitors to use themselves, but it shouldn't be the official site text. Visa terms are often mistranslated, and Google doesn't index browser translations. Use reviewed translations.

**Will the English site change?**
No. English stays at the same addresses (`/`, `/about`…), so existing links and search results keep working.

**What if a translation is missing?**
The English text is shown for that phrase (see [step 5.4](#54-load-translations-per-request-i18nrequestts)). The page never shows blanks or key names.

**Can we add more languages later (for example Japanese)?**
Yes. Add the code to `locales` in `i18n/routing.ts`, add `messages/ja.json` and a font if needed. No page changes are required.

**Do the Sinhala and Tamil fonts slow the site down?**
No. They're already set up and only download when Sinhala or Tamil text is on the page.

**Who updates translations after launch?**
Whoever edits the website's text. With a spreadsheet or translation tool, staff can update `si.json` and `ta.json` without changing code.
