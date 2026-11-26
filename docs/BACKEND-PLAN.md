# Backend and admin panel plan

**Project:** Greenway Visa Center website
**Purpose:** agree **what** we build and **in what order**, before writing any backend code.
**Companion guide:** [BACKEND-IMPLEMENTATION.md](BACKEND-IMPLEMENTATION.md) has the step-by-step code for the core parts (database, spam protection, email, login, inquiries, newsletter, retention, deployment). Where the two differ, **this plan decides scope and order**.
**Status (19 Nov 2026):** Phases 1–8 built and tested locally (Phase 8 without deployment). **Deployment is on hold** until the business email and paid accounts are ready; see [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md). Decisions are in [§9](#9-decisions-agreed-17-nov-2026).

---

## Contents

1. [Summary](#1-summary)
2. [Decisions already made](#2-decisions-already-made)
3. [Analysis: what on the site changes over time](#3-analysis-what-on-the-site-changes-over-time)
4. [The admin panel](#4-the-admin-panel)
5. [How admin changes reach the website](#5-how-admin-changes-reach-the-website)
6. [Data model](#6-data-model)
7. [Tools and packages](#7-tools-and-packages)
8. [Phases](#8-phases)
9. [Decisions (agreed)](#9-decisions-agreed-17-nov-2026)
10. [Not in scope (for now)](#10-not-in-scope-for-now)

---

## 1. Summary

The backend has two jobs:

1. **Capture and manage enquiries.** Save every form submission, alert staff, and give them a console to follow up.
2. **Let staff update the website without a developer.** Dates, opening hours, contact details, the IELTS popup, testimonials, team and FAQs are edited in the admin panel and appear on the site within seconds.

Everything runs inside the existing Next.js app, with **one database (PostgreSQL on Neon)**. There's no separate server and no Redis.

The admin panel will have ten areas:

```
Dashboard · Inquiries · IELTS · Promotions · Content · Site settings · Newsletter · Staff · Activity log · System
```

**Estimated effort:** about 19–24 working days for everything in Phases 1–8. You can go live after Phase 1, with enquiries saved and staff emailed, about 3 days in.

---

## 2. Decisions already made

| Decision | Choice | Why |
|---|---|---|
| Where the backend runs | Inside this Next.js app (server actions + route handlers) on Vercel | One codebase, one deployment, shared types |
| Database | PostgreSQL on **Neon**, Singapore region | Managed, point-in-time restore, free to start |
| Redis / Upstash | **Not used** | One fewer service to pay for, secure and maintain. Rate limiting uses a small Postgres table; Better Auth stores its login rate limits in Postgres too. |
| Staff login | **Better Auth**, accounts stored in our database | No per-user fees; roles built in |
| Email | **Resend** | Simple; templates as React components |
| Bot protection | **Cloudflare Turnstile** + hidden honeypot field | Free, privacy-friendly, usually invisible |
| Editable content | **Our own admin panel**, not a third-party CMS | The editable items are small and structured (dates, lists, settings). A CMS would add a second login, a second bill and a second place to look. |
| Safety net | Values currently in the code become **defaults** | If the database is ever unreachable, the site shows the defaults instead of breaking (§5.3). |

---

## 3. Analysis: what on the site changes over time

I went through every page and data file. Everything that currently needs a code change to update falls into one of three groups.

### 3.1 Changes often: must be editable in the admin panel

| Item | Where it shows today | Where it lives in code | Problem today |
|---|---|---|---|
| **IELTS batch start date** | Home IELTS section, IELTS service FAQ, IELTS blog post | `app/(site)/page.tsx:285`, `lib/services.ts:200`, `lib/blog.ts:55` | Shows the placeholder `[START DATE]` in three places |
| **IELTS seats, schedule, open/closed** | "Limited seats", "New batch open" (quick path 05), popup | `lib/site.ts`, `components/home/ielts-popup.tsx` | Fixed text; can't say "Fully booked" |
| **IELTS popup** (show/hide, dates, text, image, button) | Every home-page load | `components/home/ielts-popup.tsx` | Can't be turned off or changed without a deploy |
| **Holiday and special closures** (Poya days, Christmas…) | Contact "Opening hours" card says only "Closed Sundays & public holidays" | `app/(site)/contact/page.tsx` | No way to announce "Closed tomorrow" |
| **Testimonials** | Home testimonials carousel | `lib/site.ts:153` | Still `[Client name]` placeholders |
| **Team members** | About page team section | `app/(site)/about/page.tsx:51–54` | Still `[Consultant name]` placeholders |

### 3.2 Changes sometimes: editable in "Site settings"

| Item | Where it shows | Where it lives in code |
|---|---|---|
| Office phone, WhatsApp number, email | Header, footer, contact page, quick-contact bar, popup, emails, structured data for Google | `lib/site.ts` → `contact` |
| Address, Google Maps link and embed | Footer, contact page, map, structured data | `lib/site.ts` → `contact` |
| Opening hours | Footer, contact page, structured data (Google hours) | `lib/site.ts` → `contact.hours`, `components/site/business-schema.tsx` |
| Social links (Facebook, Instagram, TikTok) | Footer, contact page | `lib/site.ts` → `contact` |
| Home FAQ questions and answers | Home FAQ section | `lib/site.ts:159` |
| Key figures ("40+ years") | Home hero chips, About facts, footer badge | `app/(site)/page.tsx:58`, `about/page.tsx:43`, `footer.tsx:62` |
| Eligibility budget amounts | Eligibility step "Budget" | `components/eligibility/eligibility-flow.tsx:31` (`[AMOUNT]` placeholders) |
| Who gets new-enquiry emails | Email alerts | Planned as an environment variable; better as a setting staff can change |

### 3.3 Rarely changes: stays in code (developer updates)

| Item | Why it stays in code |
|---|---|
| Service pages (`lib/services.ts`) and destination pages (`lib/destinations.ts`) | Long, structured, SEO-sensitive content that changes a few times a year. A developer edit is safer. It can move to the admin panel later. |
| Privacy Policy and Terms | Legal text should be reviewed before it changes; a code change gives a review step and history. Fill the remaining placeholders (`[Publish date]`, retention period, fees) once, now. |
| Navigation, page layout, design | Structural |
| The destination count ("8 study destinations") | **Calculated** from the destinations list, so it updates itself when a destination is added |
| Blog posts | **Built (26 Nov 2026):** Admin → Blog. Staff write, edit, publish, unpublish, schedule (future date) and delete articles; the original articles are copied in the first time. Same permission as Website content. |

### 3.4 Small inconsistencies to fix along the way

- **Contact method names differ.** The contact form uses `"Phone call"`, while the eligibility flow and admin use `"Call"`. The database will store one value (`Call`) and show "Phone call" as the label.
- **The IELTS blog post** has the batch date written into the article. It will link to the IELTS page ("see the next batch date") instead, so articles never go out of date.
- **"Book a free consultation"** links to the home CTA section; there's no booking system yet. That's fine for now; booking is a later option (§10).

---

## 4. The admin panel

### 4.1 Map

```
/admin
├─ Dashboard              overview and to-do
├─ Inquiries              inbox, detail, notes, status, assign, export
├─ IELTS
│   ├─ Batches            dates, schedule, seats, open/closed
│   └─ Registrations      who registered for which batch, seats left
├─ Promotions             IELTS popup (and any future popup or top banner)
├─ Content
│   ├─ Testimonials
│   ├─ Team
│   └─ FAQs
├─ Eligibility check      questions, “show only if” rules, results, preview, publish, versions
├─ Site settings
│   ├─ Contact & social
│   ├─ Opening hours & closures
│   ├─ Key figures
│   └─ Notifications      who receives new-enquiry emails
├─ Newsletter             subscribers, export
├─ Staff                  accounts and roles (admins only)
├─ Activity log           who changed what, when (admins and super admins)
├─ System                 health, retention, maintenance mode (super admin only)
└─ My account             password, two-factor authentication
```

### 4.2 What each area does

**Dashboard**
- Cards: new enquiries today, awaiting first reply, in progress, average time to first reply, next IELTS batch with seats left.
- "Needs attention": enquiries still New after 24 hours, a batch starting within 7 days with open seats, and a popup that expires soon.
- The last 10 enquiries.

**Inquiries** (detail in the companion guide, §9)
- Tabs by source (Contact, Eligibility, IELTS), search, status filter, "Assigned to me", pagination.
- Detail panel: all the details and eligibility answers, plus WhatsApp, Call and Email buttons, status, assignee, closed reason, notes, a timeline, and earlier enquiries from the same phone number.
- Export to CSV (admins only). Delete for privacy requests (admins only).

**IELTS → Batches**
- Fields: name ("January weekday batch"), start date, end date (optional), schedule ("Mon–Wed, 6–8 PM"), mode (In office / Online / Both), number of seats, fee (optional, with "show fee on website" on or off), registration open or closed.
- Status is worked out automatically:
  - **Upcoming**: open with seats left
  - **Full**: no seats left
  - **Started**: start date passed
  - **Closed**: registration turned off
- The website always shows the **next upcoming batch**. If there isn't one, it shows "New batches announced soon — register your interest" instead of an old date.

**IELTS → Registrations**
- **Website = interest only.** Choosing "IELTS Preparation" on the contact form shows an optional **"Which batch are you interested in?"** list. The enquiry is marked **Interested** in that batch and **uses no seat** (most people are just asking).
- **Staff register students**, which uses a seat: from **Admin → IELTS batches** (Register an interested person, or **Add student** for walk-in, phone and WhatsApp students; an existing enquiry is reused only when **both the phone number and the name** match, because families often share a phone; someone already registered in another batch is never moved silently, staff move them from their enquiry), or from the **enquiry panel** (register, move to another batch, cancel). Statuses: *interested* → *registered* → *cancelled*.
- Seats left = seats − registered students. At zero the site shows "Current batches are full · Join the waiting list" automatically.

**Promotions** (the IELTS popup, made reusable)
- Fields:
  - on/off
  - start and end date and time (it switches itself on and off)
  - which pages it shows on (Home only by default)
  - how often a visitor sees it: every visit (today's behaviour), once per day, or once per browser session
- Content:
  - small heading ("New Batch Registration") and main heading
  - text and up to 4 bullet points
  - image (upload)
  - button label and link
  - whether to show the phone number
- **"Link to the next IELTS batch":** when on, the popup shows the batch date and seats left automatically. Staff only update the batch, never the popup text.
- Optional: a thin **top banner** (for example "Office closed on 25 December"), using the same on/off and date fields.
- Preview button: shows the popup in the admin before saving.

**Content → Testimonials**
- Fields: quote, name (or initials), destination, visa type, optional photo, display order, published or hidden.
- A required checkbox, **"Written permission received from this person"**, must be ticked before a testimonial can be published.
- The home carousel shows only published testimonials. If there are none, the section hides itself instead of showing placeholders.

**Content → Team**
- Fields: name, role, short bio, photo, display order, visible or hidden.
- The About page shows visible members. If there are none, the team section hides itself.

**Content → FAQs**
- Questions and answers for the home page FAQ, with drag-to-reorder and show or hide.
- The FAQs on service pages stay in code for now (§3.3).

**Site settings**

| Tab | Fields |
|---|---|
| Contact & social | Office phone, WhatsApp number, email, address, Google Maps link, map embed link, Facebook, Instagram, TikTok |
| Opening hours & closures | Hours for each day (open, close or closed), and **closures**: a date or date range plus a message, such as "Closed for Vesak Poya". During a closure the contact page and footer show the message, and Google's opening hours data is updated. |
| Key figures | Years of Greenway Group heritage ("40+") and any other headline numbers |
| ~~Eligibility options~~ | Moved to **Admin → Eligibility check** (Phase 5), where every question and answer is editable |
| Notifications | Email addresses that receive new-enquiry alerts |

Every field is checked before saving. For example, phone numbers must be valid Sri Lankan numbers, and a closure's end date can't be before its start date.

**Newsletter**
- Subscriber list with status (pending, active, unsubscribed), search, CSV export (admins only), and remove.

**Staff** (admins only)
- Add a staff member, change their role, reset their password, disable or remove their account, sign them out everywhere.

**Activity log** (admins only)
- Every change to settings, content, promotions, IELTS batches and staff: who, what, when, and a short before/after summary.
- Kept for 1 year.

### 4.3 Roles (agreed)

Four roles:

| Role | Who | In one line |
|---|---|---|
| **Super admin** | The developer | Everything, including technical settings and managing admins. Can't be removed or demoted by anyone else. |
| **Admin** | Business owner or office manager | Runs the business side: everything except technical settings and super admin accounts. |
| **Consultant** | Visa consultants | Works enquiries and IELTS registrations |
| **Content editor** | Whoever updates the website | Website content and settings only; no access to enquiries or personal data |

| Area | Super admin | Admin | Consultant | Content editor |
|---|---|---|---|---|
| Dashboard | ✅ | ✅ | ✅ | ✅ (content cards only) |
| Inquiries: view, notes, status, assign | ✅ | ✅ | ✅ | — |
| Inquiries: export, delete | ✅ | ✅ | — | — |
| IELTS batches | ✅ | ✅ | ✅ view, confirm registrations | ✅ |
| Promotions, Content (testimonials, team, FAQs) | ✅ | ✅ | — | ✅ |
| Site settings: contact, hours, figures | ✅ | ✅ | — | ✅ |
| Eligibility check: edit draft, preview | ✅ | ✅ | — | ✅ |
| Eligibility check: publish | ✅ | ✅ | — | — |
| Site settings: notifications | ✅ | ✅ | — | — |
| Newsletter: view | ✅ | ✅ | — | ✅ |
| Newsletter: export | ✅ | ✅ | — | — |
| Staff: manage consultants and content editors | ✅ | ✅ | — | — |
| Staff: manage admins | ✅ | — | — | — |
| Staff: manage super admins | ✅ | — | — | — |
| Activity log | ✅ | ✅ | — | — |
| **System** page (super admin only) | ✅ | — | — | — |

**System page (super admin only):**
- **Health:** database, email and Turnstile status, last daily-job run, and a "send test email" button.
- **Retention:** the retention period setting, and a manual "run clean-up now" button.
- **Maintenance mode:** pauses all public forms, which then show "please WhatsApp us", during database work.
- **Clear site cache:** refreshes all public pages.
- **Technical log:** the full activity log, including logins and failed logins.

**Safeguards:**
- The first account, created by a script on the developer's machine, is the super admin.
- Admins can't see or change super admin accounts.
- The system always keeps at least one super admin.
- Two-factor authentication is **required** for super admins and admins, and optional for the other roles.
- **Staff sign in every morning:** sessions end at midnight Sri Lanka time (at most 16 hours) and aren't extended by use; open console tabs return to the login page (added 23 Nov 2026, `lib/staff-session.ts`).

---

## 5. How admin changes reach the website

### 5.1 Fast pages that still update instantly

Today every public page is pre-built, which is why the site is fast. We keep that:

1. Each kind of content (settings, IELTS, promotions, testimonials…) is read from the database through a **cached** function tagged with its name, for example `ielts`.
2. When staff click **Save**, the admin action clears that tag. The next visitor gets a freshly built page, and everyone after them gets the fast cached copy again.
3. Staff see their change on the live site within a few seconds of saving. No deploy, no developer.

This uses Next.js 16's built-in caching (`"use cache"`, `cacheTag`, and `updateTag`/`revalidateTag` in admin actions). We'll confirm the exact API against the Next.js docs when we build it.

### 5.2 Content that changes by date

Some things change **by themselves** at a set time: a popup's end date, a closure starting, a batch's start date passing. Two safeguards keep this accurate:

- Date-sensitive content is cached for at most **1 hour**.
- A daily job just after midnight Sri Lanka time refreshes everything that depends on dates.

### 5.3 Safety net: the site never breaks

- The values in `lib/site.ts` today stay in the code as **defaults**.
- If the database is unreachable or a setting has never been saved, the site uses the default.
- If there is no published content for a section (no testimonials, no team members, no FAQs), the section **hides itself** rather than showing placeholders.
- The built-in IELTS popup and FAQs show only until staff take over (first create, import or delete one). After that, the site shows exactly what's in the console: deleting everything removes it rather than bringing the built-in version back.
- The structure of each settings group is defined once (with Zod) and shared by the admin form and the website, so the site can never receive a malformed setting.

### 5.4 Images

Uploaded images (popup, team, testimonials) are stored **in the same PostgreSQL database** (decided in Phase 6 instead of Vercel Blob: one fewer service, and it works locally without a Vercel account). Each upload is auto-rotated, resized to fit 1600×1600 and converted to WebP with `sharp` (typically 20–250 KB), then served from `/media/<id>` with year-long caching and through `next/image` for per-screen sizes. Unused images are deleted when replaced or removed. If image volume ever grows large, the storage can move to Vercel Blob without changing the admin screens.
- **Limits:** JPG, PNG or WebP. Vercel rejects requests over 4.5 MB, so the server accepts up to **4 MB**; larger photos (most phone photos are 5–12 MB) are shrunk in the browser to at most 2400 px before upload, so staff can still pick them straight from their phone.
- **Alt text:** asked for on every upload (optional for decorative photos), for accessibility.

---

## 6. Data model

| Table | Holds | Phase |
|---|---|---|
| `user`, `session`, `account`, `verification`, `rateLimit` | Staff accounts and logins (generated by Better Auth) | 2 |
| `inquiries` | Every enquiry. Also `locale` (for future languages, default `en`) and `ielts_batch_id`. | 1 |
| `inquiry_events` | Timeline: created, status change, note, assignment | 1 |
| `rate_limits` | Hashed IP + time window + count (deleted after 1 day) | 1 |
| `site_settings` | One row per settings group (`contact`, `hours`, `figures`, `notifications`), stored as checked JSON | 4 |
| `eligibility_forms` | Versions of the eligibility check (draft, published, archived) as validated JSON; enquiries store `eligibility_result` and `eligibility_version` | 5 |
| `closures` | Start date, end date, message | 4 |
| `ielts_batches` | Name, dates, schedule, mode, seats, fee, show-fee, registration open | 4 |
| *(on `inquiries`)* `ielts_batch_id`, `ielts_registration` | Batch chosen on the contact form and seat status (requested, confirmed, cancelled). Stored on the enquiry: one enquiry = one seat request | 4 |
| `promotions` | Popup or banner: on/off, start and end, pages, frequency, content, image, link to IELTS | 5 |
| `testimonials` | Quote, name, destination, visa, photo, permission confirmed, published, order | 5 |
| `team_members` | Name, role, bio, photo, visible, order | 5 |
| `faqs` | Question, answer, visible, order | 5 |
| `media` | Uploaded image URL, alt text, size, uploaded by | 5 |
| `newsletter_subscribers` | Email, status, token, dates | 6 |
| `audit_log` | Who, action, what, before/after summary, when | 2 (grows with each phase) |
| *(later)* `posts`, `appointments` | Blog and booking, if approved | 8 |

---

## 7. Tools and packages

| Package | Type | Purpose | Phase |
|---|---|---|---|
| `drizzle-orm` | dependency | Database queries | 1 |
| `@neondatabase/serverless` | dependency | Neon driver | 1 |
| `drizzle-kit` | dev | Migrations; Drizzle Studio for browsing data | 1 |
| `dotenv`, `tsx` | dev | Run database tools and scripts with `.env.local` | 1 |
| `@marsidev/react-turnstile` | dependency | Turnstile widget | 1 |
| `resend`, `@react-email/components` | dependency | Email sending and templates | 1 |
| `better-auth` | dependency | Staff login, roles, sessions, 2FA | 2 |
| `sharp` | dependency | Resize uploaded images (already used by Next.js) | 6 |
| `vitest`, `@playwright/test` | dev | Unit and end-to-end tests | throughout |
| `react-email` | dev (optional) | Preview email templates | 1 |
| `@sentry/nextjs` | optional | Error alerts in production | 7 |

**Not used:** Upstash and Redis (replaced by Postgres), Prisma (Drizzle instead), and any external CMS.

**Services:** Vercel (hosting, cron), Neon (database and uploaded images), Resend (email) and Cloudflare (Turnstile). All four have free tiers that cover launch.

---

## 8. Phases

Each phase ends with something working that can be deployed.

| # | Phase | What's delivered | Effort |
|---|---|---|---|
| **1** | **Capture** | Database set up; Contact, Eligibility and IELTS enquiries saved with `GVC-` references; honeypot, Turnstile and rate limiting; staff email alerts and visitor confirmation email. **Can go live here.** | 3 days |
| **2** | **Admin access** | Staff login, roles, Staff page, admin shell with real navigation, Dashboard skeleton, activity log, "My account" (password, optional 2FA) | 2 days |
| **3** | **Inquiries console** | Real inbox: filters in the URL, detail panel, status, notes, assign, timeline, CSV export, delete. Sample data removed. | 2–3 days |
| **4** | **Site settings + IELTS** | Settings framework with caching and defaults; Contact, Hours & closures, Key figures, Eligibility options, Notifications; IELTS batches and registrations; every `[START DATE]` and `[AMOUNT]` replaced by live data | 3–4 days |
| **5** | **Eligibility check builder** | Questions with “show only if” conditions, result rules (first match wins, default last), test tool, draft → preview → publish (admins), version history and restore, `?goal=` link names for ads; each enquiry stores the result and form version. Replaces the budget options in Site settings. | 4–5 days |
| **6** | **Promotions + content** | Popup manager (schedule, frequency, preview, link to IELTS); optional top banner; Testimonials, Team, FAQs; image uploads | 3–4 days |
| **7** | **Newsletter** | Double opt-in, confirm and unsubscribe links, subscriber list and export | 1 day |
| **8** | **Privacy and go-live** | Daily retention clean-up, Privacy Policy updated, security checks, backups drill, monitoring, final tests, production launch | 1–2 days |
| | **Total** | | **about 19–24 days** |
| 9 | *Optional later* | Blog editor in admin, appointment booking, WhatsApp alerts to staff, simple reports | separately estimated |

**Before Phase 1, from you:**
- A Neon project (Singapore region) with its connection string in `.env.local`
- A Resend account
- A Cloudflare account (for Turnstile)
- A business email address on your domain, for sending and receiving notifications

The domain email can come slightly later; for local testing we can use Resend's test sender.

**What changes for visitors in each phase:** nothing visible until Phase 4, apart from the anti-spam check on forms and the confirmation email. From Phase 4 on, placeholders disappear as staff fill in the real details.

---

## 9. Decisions (agreed 17 Nov 2026)

| # | Question | Decision |
|---|---|---|
| 1 | Roles | **Super admin + Admin + Consultant + Content editor** (§4.3) |
| 2 | Popup frequency | **Once per day** by default. It's a setting, so it can be switched to every visit or once per session. |
| 3 | IELTS seats | **Automatic.** Seats left = seats − registered students. Website enquiries only record interest; staff register students (revised 17 Nov 2026). |
| 4 | IELTS fee on the website | A **show or hide setting on each batch** |
| 5 | Top banner | **Build it** with the popup manager (Phase 6) |
| 6 | Blog editing in admin | **Built** (26 Nov 2026): Admin → Blog |
| 7 | Retention period for closed enquiries | **3 years** with no activity, adjustable on the System page; confirm with your advisor before launch. Enquiries never closed are deleted after **twice** that period with no activity (added 23 Nov 2026), so nothing is kept forever because nobody closed it. |
| 8 | Who receives enquiry emails | **A shared inbox + the office manager**, editable under Site settings → Notifications. Until the business email exists, alerts go to the developer's address. |
| 9 | Language readiness | **Now:** a `locale` column on enquiries and error codes in form responses from Phase 1 |

### 9.1 Accounts created with a personal email (temporary)

The Neon, Vercel, Resend, Cloudflare and GitHub accounts start on the developer's personal email, because the business email doesn't exist yet. Nothing is rebuilt when it changes. When the business email is ready:

| Service | What to do | Effect on the site |
|---|---|---|
| **Neon** | Create an organisation, add the business email as owner and move the project into it, or simply change the account email | None. The database, data and connection string stay the same. |
| **Vercel** | Create a team owned by the business email and **transfer the project** to it | None. Domain, environment variables and deployments move with it. |
| **Resend** | Invite the business email to the team, or change the account email | None. The "from" address depends on the **verified domain**, not the account email. |
| **Cloudflare** | Change the account email, or add the business email as a member | None. The Turnstile keys stay the same. |
| **GitHub** | Transfer the repository to an organisation owned by the business email, and keep the developer as a member | None. Vercel reconnects automatically after the transfer. |
| **Website settings** | Site settings → Contact (public email) and Notifications (alert recipients) in the admin panel | Public email and alerts switch over immediately, with no code change |

Until then:
- Turn on two-factor authentication for every account.
- Keep all logins in a password manager.
- Don't reuse the personal email's password.

**Before launch:** Resend needs the **domain** (`greenwayvisacenter.lk`) verified to send to anyone. Until then, its test sender only delivers to the account owner's own email address, which is fine for development.

---

## 10. Not in scope (for now)

- Editing service and destination pages in the admin panel (they stay in code; can move later)
- Editing the Privacy Policy and Terms in the admin panel (legal text stays under review in code)
- Appointment booking (Cal.com or custom), WhatsApp Business API alerts, reports: optional Phase 9
- Sinhala and Tamil content: see [LANGUAGE-IMPLEMENTATION.md](LANGUAGE-IMPLEMENTATION.md). The admin panel itself stays in English.
- A mobile app
