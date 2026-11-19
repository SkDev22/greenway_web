# Greenway Visa Center — website

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Zod.

## Run it

1. Install Node.js 20.9+ (LTS) from https://nodejs.org
2. In this folder:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:3000

## Pages

| Route | What it is |
| --- | --- |
| `/` | Home (desktop + mobile layouts, mega menus, mobile menu sheet, promo sheet) |
| `/contact` | Contact page and enquiry form (`?service=` preselects a service) |
| `/eligibility` | 7-step eligibility check (`?goal=study\|pr\|visit\|travel` preselects step 1) |
| `/admin/inquiries` | Staff inquiries inbox (sample data) |

## Where things live

- `app/globals.css`: design tokens ("Calm Passport"), light and dark, exposed to Tailwind through `@theme`
- `lib/site.ts`: all site copy and data (services, destinations, FAQs, contact details)
- `components/ui/*`: Button / Badge / Field primitives (shadcn-style, `cva`)
- `app/actions.ts`: server actions for the enquiry, eligibility and newsletter forms
- `lib/inquiries.ts`: `saveInquiry()`, which you connect to your database or email

## Before launch

- Swap the striped photo/map placeholders for real WebP/AVIF images (`next/image`) and a Maps embed.
- Replace `[PLACEHOLDER]` copy: testimonials, blog titles, IELTS start date, budget amounts, KPI numbers.
- Connect `saveInquiry()` and the newsletter action to real storage or notifications.
- Add authentication in front of `/admin`.

## Languages (planned)

The site is English-only for now. The EN / සිංහල / தமிழ் switcher has been removed until translations are ready.
The full plan (setup, translation workflow, typography, SEO and testing) is in
[docs/LANGUAGE-IMPLEMENTATION.md](docs/LANGUAGE-IMPLEMENTATION.md).

## Backend (planned)

Form submissions are validated but not stored yet (`lib/inquiries.ts` only logs them), and the admin console uses sample data.
The full plan (database, spam protection, email notifications, staff login, admin console, newsletter, privacy, deployment and testing) is in
[docs/BACKEND-IMPLEMENTATION.md](docs/BACKEND-IMPLEMENTATION.md).
The agreed scope (including what staff can edit in the admin panel) and build order are in [docs/BACKEND-PLAN.md](docs/BACKEND-PLAN.md).
Staff instructions for editing the eligibility check (questions, conditions, results, publishing) are in [docs/ELIGIBILITY-BUILDER-GUIDE.md](docs/ELIGIBILITY-BUILDER-GUIDE.md).
How to put the site live (accounts, costs, DNS, database, email, hosting, first-time setup, go-live checks) is in [docs/DEPLOYMENT-GUIDE.md](docs/DEPLOYMENT-GUIDE.md).
