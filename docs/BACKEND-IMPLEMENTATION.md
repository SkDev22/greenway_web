# Backend implementation guide

**Project:** Greenway Visa Center website (Next.js 16 · React 19 · Tailwind CSS v4 · Zod 4)
**Goal:** save every enquiry safely, notify staff straight away, and give staff a secure console to manage enquiries and newsletter sign-ups.
**Status (23 Nov 2026):** **built.** Everything in this guide is implemented and tested locally (BACKEND-PLAN Phases 1–8); deployment is on hold (see [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md)). This guide is now a record of how the core parts were built. Where the code differs from a snippet here, **the code is correct**: file names and details changed during the build (for example `lib/admin-queries.ts` became `lib/admin/inquiries.ts`, and uploads, settings and the eligibility builder were added from the plan). For how things work today, read the code and the comments at the top of each file.

> **Scope and order are set by [BACKEND-PLAN.md](BACKEND-PLAN.md)**, which adds the admin-editable content (site settings, IELTS batches, promotions, testimonials, team, FAQs). This guide is the how-to for the core parts. Its phase numbers differ from the plan's; follow the plan's order.

This guide is for two groups:

- **Greenway owners and staff:** read [1. What the backend does](#1-what-the-backend-does-in-plain-terms), [2. Decisions and accounts](#2-decisions-and-accounts-to-set-up-first), [12. Privacy and data protection](#12-privacy-and-data-protection) and [16. Go-live checklist](#16-go-live-checklist).
- **Developers:** read the whole guide. Each phase is self-contained, ends with a working site, and can be shipped on its own.

> Library APIs change over time. The code here matches the versions current when this guide was written (late 2026). Before each phase, skim the linked official docs and adjust if something has moved.

---

## Contents

1. [What the backend does, in plain terms](#1-what-the-backend-does-in-plain-terms)
2. [Decisions and accounts to set up first](#2-decisions-and-accounts-to-set-up-first)
3. [Current state of the code](#3-current-state-of-the-code)
4. [Architecture](#4-architecture)
5. [Phase 1: Database and saving enquiries](#5-phase-1-database-and-saving-enquiries)
6. [Phase 2: Spam protection](#6-phase-2-spam-protection)
7. [Phase 3: Email notifications](#7-phase-3-email-notifications)
8. [Phase 4: Staff login](#8-phase-4-staff-login)
9. [Phase 5: Admin console with real data](#9-phase-5-admin-console-with-real-data)
10. [Phase 6: Newsletter](#10-phase-6-newsletter)
11. [Phase 7: Data retention and deletion](#11-phase-7-data-retention-and-deletion)
12. [Privacy and data protection](#12-privacy-and-data-protection)
13. [Phase 8: Deployment](#13-phase-8-deployment)
14. [Testing](#14-testing)
15. [Security checklist](#15-security-checklist)
16. [Go-live checklist](#16-go-live-checklist)
17. [Later phases](#17-later-phases)
18. [Environment variables reference](#18-environment-variables-reference)
19. [Effort and order](#19-effort-and-order)
20. [FAQ](#20-faq)

---

## 1. What the backend does, in plain terms

Today, when a visitor fills in the Contact form or the Eligibility check, the website checks the details and says "Thank you". After that, the enquiry goes nowhere. Nobody is told, and nothing is stored.

After this work:

1. **The enquiry is saved** in a database, a secure online store that keeps every enquiry permanently, with a reference number such as `GVC-1043`.
2. **Staff get an email** within seconds: who it is, what they want, and buttons to WhatsApp, call or email them.
3. **The visitor gets a confirmation email** if they gave an email address.
4. **Staff log in to the console** at `/admin`. They see every enquiry, mark progress (New → Contacted → In progress → Closed), add notes, assign enquiries to a consultant and export a spreadsheet.
5. **Bots are blocked**, so the inbox fills with real people rather than spam.
6. **Newsletter sign-ups are stored**, confirmed by email, and easy to unsubscribe from.
7. **Old enquiries are deleted automatically** after the retention period you choose, as privacy law expects.

Everything runs inside the existing Next.js project. There is no separate server to look after.

---

## 2. Decisions and accounts to set up first

### 2.1 Decisions for the business

| Decision | Recommendation | Why it matters |
|---|---|---|
| Business email address | `info@greenwayvisacenter.lk` on Google Workspace or Zoho Mail | Emails sent "from" a Gmail address through a sending service often land in spam. Notifications need a domain address. |
| Who receives new-enquiry emails | A shared inbox (`info@`) plus the office manager | If only one person gets them, enquiries are missed when that person is away. |
| Staff accounts | One per person, never shared | The console records who changed what. Remove access when someone leaves. |
| Roles | **Admin** (manages staff, deletes and exports data) and **Consultant** (works enquiries) | Limits who can delete or export personal data. |
| Retention period | Delete closed enquiries 3 years after the last activity (confirm with your advisor) | Required for the Privacy Policy, which currently has a placeholder. |
| Data location | Singapore (AWS `ap-southeast-1`), the nearest region to Sri Lanka | Fastest for visitors and staff. It must be stated in the Privacy Policy, because data is stored outside Sri Lanka. |

### 2.2 Accounts to create

All have free tiers that are enough at launch. Check each provider's current pricing page before you sign up.

| Service | Used for | Sign-up |
|---|---|---|
| **GitHub** | Stores the code. Vercel deploys from it. | github.com |
| **Vercel** | Hosting | vercel.com |
| **Neon** | PostgreSQL database | neon.tech (or install it from the Vercel Marketplace) |
| **Resend** | Sending email | resend.com |
| **Cloudflare** | Turnstile bot protection (free, and no puzzles for visitors) | dash.cloudflare.com → Turnstile |
| **Domain registrar** | `greenwayvisacenter.lk` DNS records | Your `.lk` registrar |

Create the accounts with a business email the company controls, not a personal one, and give at least two people access.

---

## 3. Current state of the code

> **Historical.** This table describes the code *before* the backend was built (sample inbox data, `saveInquiry()` only logging). All the changes in the right-hand column have been made; `lib/sample-inquiries.ts` has been deleted.

| File | What it did before the backend | What changed |
|---|---|---|
| [app/actions.ts](../app/actions.ts) | `submitEnquiry`, `submitEligibility` and `subscribeNewsletter` server actions. They validate input with Zod and call `saveInquiry`. | Add spam checks and real newsletter storage. The validation stays. |
| [lib/inquiries.ts](../lib/inquiries.ts) | `saveInquiry()` **only logs** and returns a random `GVC-####` reference. Throwing from it already shows the form's "couldn't send" message. | Write to the database and queue notifications. |
| [lib/sample-inquiries.ts](../lib/sample-inquiries.ts) | Fake inbox rows | Delete it in Phase 5. |
| [app/admin/layout.tsx](../app/admin/layout.tsx) | Console shell with a placeholder "Staff member" and `#` links (Appointments, IELTS batches, Blog posts) | Protect it with login. Show the real user. Hide unfinished links. |
| [app/admin/inquiries/page.tsx](../app/admin/inquiries/page.tsx) | Renders `sampleInquiries` | Query the database. |
| [components/admin/inquiries-inbox.tsx](../components/admin/inquiries-inbox.tsx) | Client-side tabs, search, status filter and detail panel. The KPIs show `[00]`. | Move filters to the URL, add actions (status, notes, assign) and real KPIs. |
| [components/contact/contact-form.tsx](../components/contact/contact-form.tsx) | Contact form using `useActionState` | Add the Turnstile widget and a honeypot field. |
| [components/eligibility/eligibility-flow.tsx](../components/eligibility/eligibility-flow.tsx) | Multi-step flow that calls `submitEligibility(object)` | Pass a Turnstile token. |
| [components/site/newsletter-form.tsx](../components/site/newsletter-form.tsx) | Footer sign-up | Add a honeypot field and change the success text to "check your inbox". |
| [app/(site)/privacy/page.tsx](../app/(site)/privacy/page.tsx) | Draft policy with `[retention]` and `[Publish date]` placeholders | Fill in the retention period, the list of processors and the date. |
| [app/robots.ts](../app/robots.ts) | Already disallows `/admin` | No change |

The good news: the form components and server actions already handle the **success**, **validation error** and **server error** states. The backend plugs in underneath without UI changes, apart from the anti-spam widget.

---

## 4. Architecture

```
Visitor's browser
   │  form submit (Server Action)
   ▼
Next.js on Vercel (region: Singapore)
   ├─ app/actions.ts ─── spam checks (Turnstile + rate limit + honeypot)
   │        │
   │        ▼
   │   lib/inquiries.ts ── INSERT ──► Neon Postgres (Singapore)
   │        │
   │        └─ after() ──► Resend ──► staff inbox + visitor confirmation
   │
   ├─ /admin/*  (Better Auth session required)
   │        └─ server components query Postgres; server actions update it
   │
   ├─ /api/auth/*            Better Auth endpoints
   ├─ /api/cron/retention    daily clean-up (Vercel Cron)
   └─ /newsletter/*          confirm and unsubscribe links
```

### 4.1 Technology choices

| Layer | Choice | Why |
|---|---|---|
| Database | **PostgreSQL on Neon** | Managed, serverless, with point-in-time restore and database "branches" for testing. |
| Database access | **Drizzle ORM** + `drizzle-kit` | Schema in TypeScript, typed queries, plain SQL migrations, no heavy runtime. |
| Auth | **Better Auth** with its Drizzle adapter and `admin` plugin | Email and password login, roles, sessions, built-in login rate limiting. It runs inside the app. |
| Email | **Resend** + **React Email** | Simple API. Templates are React components. |
| Bot protection | **Cloudflare Turnstile** | Free and privacy-friendly. Usually invisible to visitors. |
| Rate limiting | **A small Postgres table** (`rate_limits`) | Stops floods from one IP address, with no extra service to run or pay for. |
| Background work | `after()` from `next/server` | Sends email after the visitor already has the response, so a slow email never blocks or breaks the form. |
| Scheduled jobs | **Vercel Cron** | Daily retention clean-up |

### 4.2 Final folder structure

```
app/
  actions.ts                        (updated)
  admin/
    login/page.tsx                  (new, public)
    (console)/                      (new route group, login required)
      layout.tsx                    (moved from app/admin/layout.tsx)
      page.tsx                      (moved: redirects to /admin/inquiries)
      inquiries/page.tsx            (moved and updated)
      inquiries/export/route.ts     (new: CSV export)
      staff/page.tsx                (new: admin only)
      actions.ts                    (new: status, notes, assign, delete)
  api/
    auth/[...all]/route.ts          (new)
    cron/retention/route.ts         (new)
  newsletter/
    confirm/route.ts                (new)
    unsubscribe/route.ts            (new)
emails/
  new-inquiry.tsx                   (new: staff notification)
  inquiry-received.tsx              (new: visitor confirmation)
  confirm-subscription.tsx          (new)
lib/
  db/
    index.ts                        (new: Drizzle client)
    schema.ts                       (new: app tables)
    auth-schema.ts                  (new: generated by Better Auth)
  auth.ts                           (new: Better Auth server)
  auth-client.ts                    (new: Better Auth browser client)
  auth-guard.ts                     (new: requireStaff / requireAdmin)
  email.ts                          (new: Resend client + send helpers)
  spam.ts                           (new: Turnstile, rate limit, IP)
  phone.ts                          (new: Sri Lankan numbers → +94)
  inquiries.ts                      (rewritten)
  admin-queries.ts                  (new)
scripts/
  create-staff.ts                   (new: first admin account)
drizzle/                            (generated SQL migrations, committed)
drizzle.config.ts                   (new)
proxy.ts                            (new: quick redirect for /admin)
vercel.json                         (new: cron schedule)
.env.example                        (new: list of variables, no secrets)
```

> `app/admin/login` must sit **outside** the protected layout, or the login page would redirect to itself. The `(console)` route group does that without changing any URLs: `/admin/inquiries` stays `/admin/inquiries`.

---

## 5. Phase 1: Database and saving enquiries

**Outcome:** every Contact and Eligibility submission is stored with a real, sequential reference number.

### 5.1 Create the database

1. In Neon, create a project named `greenway-web` in region **AWS Asia Pacific (Singapore)**.
2. Copy the **pooled** connection string (the host contains `-pooler`). It looks like
   `postgresql://user:password@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`.
3. In the project root, create `.env.local`. It is git-ignored already; check that `.gitignore` contains `.env*`.

```bash
DATABASE_URL="postgresql://...-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
```

4. Create `.env.example` (committed) listing every variable with empty values. See [§18](#18-environment-variables-reference).

### 5.2 Install packages

```bash
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit dotenv tsx
```

Add scripts to `package.json`:

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio"
  }
}
```

### 5.3 Drizzle config

`drizzle.config.ts`:

```ts
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: "./lib/db/*schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
  strict: true,
});
```

### 5.4 Database client

`lib/db/index.ts`:

```ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as appSchema from "./schema";
import * as authSchema from "./auth-schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

export const schema = { ...appSchema, ...authSchema };
export const db = drizzle({ client: neon(url), schema });
```

> This file deliberately does **not** import `server-only`, so the `scripts/` files can use it. It is still only ever imported by server code.
>
> The `neon-http` driver is the fastest choice for one-off queries, but it does not support interactive transactions. Use `db.batch([...])` for several writes that must succeed together. If you later need `db.transaction()`, switch to `drizzle-orm/neon-serverless` with a `Pool`.

Until Phase 4, create an empty `lib/db/auth-schema.ts` containing `export {};` so the import resolves.

### 5.5 Schema

`lib/db/schema.ts`:

```ts
import { sql } from "drizzle-orm";
import {
  index, jsonb, pgEnum, pgSequence, pgTable, text, timestamp, uuid,
} from "drizzle-orm/pg-core";
// After Phase 4, uncomment this and the `references` lines below:
// import { user } from "./auth-schema";

export const inquirySource = pgEnum("inquiry_source", ["Contact", "Eligibility", "Booking", "IELTS"]);
export const inquiryStatus = pgEnum("inquiry_status", ["New", "Contacted", "In progress", "Closed"]);
export const contactMethod = pgEnum("contact_method", ["WhatsApp", "Call", "Email"]);
export const inquiryEventType = pgEnum("inquiry_event_type", ["created", "status", "note", "assigned"]);
export const subscriberStatus = pgEnum("subscriber_status", ["pending", "active", "unsubscribed"]);

/** Gives readable, sequential references: GVC-1001, GVC-1002, … */
export const inquiryRefSeq = pgSequence("inquiry_ref_seq", { startWith: 1001 });

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ref: text("ref").notNull().unique().default(sql`'GVC-' || nextval('inquiry_ref_seq')`),
    source: inquirySource("source").notNull(),
    status: inquiryStatus("status").notNull().default("New"),

    name: text("name").notNull(),
    phone: text("phone").notNull(),             // as typed: "077 123 4567"
    phoneE164: text("phone_e164").notNull(),    // normalised: "+94771234567"
    email: text("email"),
    service: text("service").notNull(),
    method: contactMethod("method").notNull(),
    message: text("message"),
    answers: jsonb("answers").$type<Record<string, string>>(), // eligibility answers
    consentAt: timestamp("consent_at", { withTimezone: true }),

    assignedTo: text("assigned_to"), // .references(() => user.id, { onDelete: "set null" }),
    closedReason: text("closed_reason"), // "Enrolled", "Not interested", "Unreachable", …
    firstContactedAt: timestamp("first_contacted_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [
    index("inquiries_created_idx").on(t.createdAt),
    index("inquiries_status_created_idx").on(t.status, t.createdAt),
    index("inquiries_phone_idx").on(t.phoneE164),
  ],
);

/** Timeline for each enquiry: creation, status changes, notes and assignments. */
export const inquiryEvents = pgTable(
  "inquiry_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    inquiryId: uuid("inquiry_id").notNull().references(() => inquiries.id, { onDelete: "cascade" }),
    type: inquiryEventType("type").notNull(),
    body: text("body"),
    fromStatus: inquiryStatus("from_status"),
    toStatus: inquiryStatus("to_status"),
    actorId: text("actor_id"), // .references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("inquiry_events_inquiry_idx").on(t.inquiryId, t.createdAt)],
);

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  status: subscriberStatus("status").notNull().default("pending"),
  token: text("token").notNull().unique(), // used in confirm and unsubscribe links
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
});

export type InquiryRow = typeof inquiries.$inferSelect;
export type InquiryEventRow = typeof inquiryEvents.$inferSelect;
```

Design notes:

- **Statuses match the existing console UI** (`New`, `Contacted`, `In progress`, `Closed`). `closedReason` records why an enquiry was closed, so you can later report how many enquiries became students.
- **Two phone columns:** the original is shown to staff; the `+94…` version builds `wa.me` links and finds repeat enquirers.
- **No raw IP address is stored.** Rate limiting keeps only a one-way hash of the IP, for one day, which follows the principle of collecting the minimum.
- Store times as `timestamptz` (UTC) and show them in `Asia/Colombo`.

### 5.6 Generate and run the first migration

```bash
npm run db:generate   # writes SQL into drizzle/0000_*.sql — read it, then commit it
npm run db:migrate    # applies it to the database in DATABASE_URL
npm run db:studio     # optional: browse the tables in your browser
```

Never edit the database structure by hand. Change `schema.ts`, generate a migration, review it, then migrate.

### 5.7 Phone helper

`lib/phone.ts`:

```ts
/** "077 123 4567" | "0771234567" | "+94 77 123 4567" → "+94771234567" */
export function toE164(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+94${digits.slice(1)}`;
  return `+${digits}`; // unexpected format: keep the digits so nothing is lost
}

export const waLink = (e164: string) => `https://wa.me/${e164.replace(/^\+/, "")}`;
```

### 5.8 Rewrite `saveInquiry`

`lib/inquiries.ts`:

```ts
import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { inquiries, inquiryEvents } from "@/lib/db/schema";
import { toE164 } from "@/lib/phone";

export type InquirySource = "Contact" | "Eligibility" | "Booking" | "IELTS";

export type NewInquiry = {
  source: InquirySource;
  name: string;
  phone: string;
  email?: string;
  service: string;
  method: "WhatsApp" | "Call" | "Email";
  message?: string;
  answers?: Record<string, string>;
  consent?: boolean;
};

/**
 * Store an inquiry and queue notifications.
 * Throws if the database write fails; the form then shows "couldn't send"
 * and keeps the visitor's details so they can try again.
 */
export async function saveInquiry(input: NewInquiry): Promise<{ ref: string }> {
  const [row] = await db
    .insert(inquiries)
    .values({
      source: input.source,
      name: input.name,
      phone: input.phone,
      phoneE164: toE164(input.phone),
      email: input.email ?? null,
      service: input.service,
      method: input.method,
      message: input.message || null,
      answers: input.answers ?? null,
      consentAt: input.consent ? new Date() : null,
    })
    .returning({ id: inquiries.id, ref: inquiries.ref });

  await db.insert(inquiryEvents).values({ inquiryId: row.id, type: "created" });

  // Phase 3: runs after the response is sent, so a slow or failed email never affects the visitor.
  // after(() => notifyNewInquiry({ ...input, ref: row.ref }).catch((e) => console.error("[notify]", e)));

  return { ref: row.ref };
}
```

### 5.9 Small changes in `app/actions.ts`

- `submitEnquiry`: pass `consent: true`. The schema already requires the checkbox.
- `submitEligibility`: pass `consent: true` **only if** the eligibility flow has a consent checkbox or clear consent wording next to the submit button. If it has neither, add one, because the visitor is giving you personal details.
- `method` is now a union type. The Zod enums already produce exactly those values, so this type-checks once you pass `parsed.data.method`.

### 5.10 Check it works

1. `npm run dev`, then submit the Contact form. The success screen shows something like `GVC-1001`.
2. `npm run db:studio`: the row is in `inquiries` and a `created` event is in `inquiry_events`.
3. Stop the database (or set a wrong `DATABASE_URL`) and submit again. The form shows "We couldn't send your enquiry" and keeps the typed values.
4. `npm run typecheck` and `npm run build` pass.

---

## 6. Phase 2: Spam protection

**Outcome:** bots and floods are rejected before anything touches the database. Use three layers; each one is cheap.

### 6.1 Honeypot field (no service needed)

A hidden field that people never see but bots fill in. Add it to the Contact, Eligibility and Newsletter forms:

```tsx
{/* Honeypot: hidden from people and screen readers; bots tend to fill it */}
<div aria-hidden="true" className="absolute left-[-9999px] h-px w-px overflow-hidden">
  <label>
    Company
    <input type="text" name="company" tabIndex={-1} autoComplete="off" />
  </label>
</div>
```

In the action, if `company` has a value, **pretend it worked** (return success with a fake reference) and save nothing. That way the bot learns nothing.

### 6.2 Cloudflare Turnstile

1. Cloudflare dashboard → Turnstile → **Add site**. Add `greenwayvisacenter.lk`, `localhost` and your Vercel preview domain. Choose the **Managed** widget mode.
2. Copy the site key and the secret key.

```bash
NEXT_PUBLIC_TURNSTILE_SITE_KEY="0x4AAAA..."
TURNSTILE_SECRET_KEY="0x4AAAA..."
```

For local development and automated tests, use Cloudflare's official **test keys** (site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`, which always pass) instead of turning verification off in code.

```bash
npm install @marsidev/react-turnstile
```

**Contact form:** put the widget inside the `<form>`. It adds a hidden `cf-turnstile-response` input automatically.

```tsx
import { Turnstile } from "@marsidev/react-turnstile";

<Turnstile
  siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
  options={{ size: "flexible", theme: "light" }}
/>
```

**Eligibility flow:** it calls the action with an object, not a form, so keep the token in state and send it:

```tsx
const [token, setToken] = useState<string | null>(null);
<Turnstile siteKey={...} onSuccess={setToken} onExpire={() => setToken(null)} />
// …
await submitEligibility({ ...details, answers, turnstileToken: token ?? "" });
```

A token can be used only once. After a failed submit, reset the widget (`ref.current?.reset()`) so a retry gets a new token.

### 6.3 Rate limiting

Rate limiting uses the **same PostgreSQL database**. There's no Redis and no extra service. At this site's traffic (a few dozen submissions a day) one tiny table is plenty.

Add the table to `lib/db/schema.ts`, then generate and run a migration:

```ts
import { integer, primaryKey } from "drizzle-orm/pg-core";

/** One row per (form + hashed IP, time window). Rows older than a day are deleted by the daily cron (§11.1). */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),                       // e.g. "enquiry:3f9a…" (hashed IP, never the raw IP)
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);
```

Add one secret to `.env.local` (any long random string). It's used to hash IP addresses so the raw IP is never stored:

```bash
HASH_SECRET="<32+ random characters>"
```

A second, free check: before inserting an enquiry, count enquiries from the same `phone_e164` in the last hour and refuse a 4th.

### 6.4 `lib/spam.ts`

```ts
import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { rateLimits } from "@/lib/db/schema";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function verifyTurnstile(token: string | null | undefined, ip?: string): Promise<boolean> {
  if (!token) return false;
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
  if (ip && ip !== "unknown") body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

const WINDOW_MS = 10 * 60 * 1000; // 10-minute windows
const LIMIT = 5;                    // max 5 submissions per form, per IP, per window

/** Fixed-window counter in Postgres: one atomic upsert per submission. */
export async function allowRequest(form: "enquiry" | "eligibility" | "newsletter", ip: string) {
  const ipHash = createHmac("sha256", process.env.HASH_SECRET!).update(ip).digest("hex").slice(0, 32);
  const windowStart = new Date(Math.floor(Date.now() / WINDOW_MS) * WINDOW_MS);

  const [row] = await db
    .insert(rateLimits)
    .values({ key: `${form}:${ipHash}`, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });

  return row.count <= LIMIT;
}
```

If the database is unreachable, this throws, and so would saving the enquiry. The form shows its normal "couldn't send, WhatsApp us" message either way.

### 6.5 Use it in the actions

At the top of `submitEnquiry` (and the same pattern in the other two):

```ts
if (formData.get("company")) return { status: "success", ref: "GVC-0000" }; // honeypot

const ip = await clientIp();
if (!(await allowRequest("enquiry", ip))) return { status: "server-error", values };
if (!(await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? ""), ip))) {
  return { status: "server-error", values };
}
```

For clearer messages, add a new state such as `{ status: "blocked"; values; message }`. Show "Too many attempts, please wait a few minutes or WhatsApp us" for the rate limit, and "Please complete the security check" for Turnstile.

Run the honeypot and rate-limit checks **before** the Turnstile call; they are cheaper.

---

## 7. Phase 3: Email notifications

**Outcome:** staff get each enquiry by email within seconds; visitors who gave an email get a confirmation.

### 7.1 Set up the sending domain in Resend

1. Resend → **Domains → Add domain**. Use a subdomain such as `mail.greenwayvisacenter.lk`, so any sending problems never affect the main domain's email.
2. Add the DNS records Resend shows (SPF, DKIM, and the MX record for bounces) at your `.lk` registrar.
3. Add a DMARC record on the root domain if you don't have one:
   `_dmarc.greenwayvisacenter.lk  TXT  "v=DMARC1; p=none; rua=mailto:info@greenwayvisacenter.lk"`
   (Move to `p=quarantine` once everything has sent correctly for a few weeks.)
4. Wait until Resend shows **Verified**, then create an API key with **Sending access** only.

```bash
RESEND_API_KEY="re_..."
EMAIL_FROM="Greenway Visa Center <enquiries@mail.greenwayvisacenter.lk>"
EMAIL_REPLY_TO="info@greenwayvisacenter.lk"
STAFF_NOTIFY_EMAILS="info@greenwayvisacenter.lk,manager@greenwayvisacenter.lk"
APP_URL="http://localhost:3000"   # production: https://greenwayvisacenter.lk
```

### 7.2 Install

```bash
npm install resend @react-email/components
npm install -D react-email   # optional: `npx email dev` previews templates in the browser
```

### 7.3 Templates

`emails/new-inquiry.tsx` (staff notification):

```tsx
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { NewInquiry } from "@/lib/inquiries";

type Props = NewInquiry & { ref: string; phoneE164: string; adminUrl: string };

export default function NewInquiryEmail(p: Props) {
  const wa = `https://wa.me/${p.phoneE164.replace(/^\+/, "")}`;
  return (
    <Html lang="en">
      <Head />
      <Preview>{`${p.ref} · ${p.source} · ${p.name} – ${p.service}`}</Preview>
      <Body style={{ backgroundColor: "#F6F5F1", fontFamily: "Inter, Arial, sans-serif" }}>
        <Container style={{ backgroundColor: "#fff", padding: 24, borderRadius: 16, maxWidth: 560 }}>
          <Heading as="h2" style={{ color: "#0B3B2C" }}>New {p.source.toLowerCase()} enquiry · {p.ref}</Heading>
          <Section>
            <Text><b>Name:</b> {p.name}</Text>
            <Text><b>Phone:</b> {p.phone} (prefers {p.method})</Text>
            {p.email && <Text><b>Email:</b> {p.email}</Text>}
            <Text><b>Service:</b> {p.service}</Text>
            {p.message && <Text><b>Message:</b><br />{p.message}</Text>}
            {p.answers && (
              <Text>
                <b>Eligibility answers:</b><br />
                {Object.entries(p.answers).map(([k, v]) => <span key={k}>{k}: {v}<br /></span>)}
              </Text>
            )}
          </Section>
          <Hr />
          <Button href={wa} style={{ background: "#25D366", color: "#fff", padding: "12px 18px", borderRadius: 10 }}>WhatsApp {p.name}</Button>{" "}
          <Button href={p.adminUrl} style={{ background: "#0B3B2C", color: "#fff", padding: "12px 18px", borderRadius: 10 }}>Open in console</Button>
        </Container>
      </Body>
    </Html>
  );
}
```

`emails/inquiry-received.tsx` (visitor confirmation) should be short and friendly: "Thank you, {name}. Your reference is {ref}. A consultant will contact you by {method} within one working day. Office hours … WhatsApp 077 6 450 100." Do **not** repeat their message or answers back to them; keep personal data out of email where you can.

React Email escapes everything you put in it, so visitor input can't inject HTML.

### 7.4 `lib/email.ts`

```ts
import "server-only";
import { Resend } from "resend";
import NewInquiryEmail from "@/emails/new-inquiry";
import InquiryReceivedEmail from "@/emails/inquiry-received";
import type { NewInquiry } from "@/lib/inquiries";
import { toE164 } from "@/lib/phone";

const resend = new Resend(process.env.RESEND_API_KEY);
const from = process.env.EMAIL_FROM!;
const replyTo = process.env.EMAIL_REPLY_TO!;
const staff = (process.env.STAFF_NOTIFY_EMAILS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export async function notifyNewInquiry(i: NewInquiry & { ref: string }) {
  const adminUrl = `${process.env.APP_URL}/admin/inquiries?ref=${i.ref}`;
  const jobs = [
    resend.emails.send({
      from,
      to: staff,
      replyTo: i.email || replyTo, // staff can hit Reply to answer the visitor directly
      subject: `${i.ref} · ${i.source} · ${i.name} – ${i.service}`,
      react: NewInquiryEmail({ ...i, phoneE164: toE164(i.phone), adminUrl }),
    }),
  ];
  if (i.email) {
    jobs.push(
      resend.emails.send({
        from,
        to: i.email,
        replyTo,
        subject: `We've received your enquiry (${i.ref})`,
        react: InquiryReceivedEmail({ name: i.name, ref: i.ref, method: i.method }),
      }),
    );
  }
  const results = await Promise.allSettled(jobs);
  for (const r of results) {
    if (r.status === "rejected") console.error("[email]", r.reason);
    else if (r.value.error) console.error("[email]", r.value.error);
  }
}
```

Then un-comment the `after(...)` line in `saveInquiry` and import `notifyNewInquiry`.

**Why `after()`:** the visitor's success screen appears as soon as the enquiry is saved. If Resend is slow or down, the enquiry is still safe in the database and visible in the console. Email is a convenience; the database is the source of truth.

### 7.5 Optional: instant WhatsApp alerts for staff

Staff often watch WhatsApp more closely than email. Two routes:

- **WhatsApp Business Platform (Cloud API)** by Meta: send a pre-approved *template* message ("New enquiry {ref} from {name}") to staff numbers. It needs a Meta Business account, business verification and template approval, which can take days. It is the official, reliable route.
- **Simpler alternative:** a Telegram bot or an email-to-push app on staff phones.

Treat this as Phase 9 work. Email is enough to launch.

### 7.6 Check it works

- Submit the Contact form with your own email. Within a few seconds the staff address gets the notification and you get the confirmation.
- In Resend → **Emails**, both show "Delivered".
- Check they arrive in Inbox, not Spam, in Gmail and Outlook. If they land in Spam, re-check the DNS records.

---

## 8. Phase 4: Staff login

**Outcome:** `/admin` requires a staff login. Admins can add and remove staff. Nobody can sign up publicly.

### 8.1 Install and configure

```bash
npm install better-auth
```

```bash
BETTER_AUTH_SECRET="<32+ random characters>"   # generate: npx @better-auth/cli secret
BETTER_AUTH_URL="http://localhost:3000"         # production: https://greenwayvisacenter.lk
```

`lib/auth.ts`:

```ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { db, schema } from "@/lib/db";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    // Public sign-up is off. Only the create-staff script (or an admin) adds accounts.
    disableSignUp: process.env.ALLOW_STAFF_SIGNUP !== "true",
    minPasswordLength: 12,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,     // refresh daily while in use
  },
  // Slows down password guessing. "database" storage works on serverless, where memory isn't shared
  // between requests. The CLI in §8.2 then also generates a `rateLimit` table.
  rateLimit: { enabled: true, storage: "database" },
  plugins: [
    admin({ defaultRole: "consultant", adminRoles: ["admin"] }),
    nextCookies(), // must be last: lets server actions set the session cookie
  ],
});

export type Session = typeof auth.$Infer.Session;
```

`app/api/auth/[...all]/route.ts`:

```ts
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const { GET, POST } = toNextJsHandler(auth);
```

`lib/auth-client.ts`:

```ts
import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({ plugins: [adminClient()] });
```

### 8.2 Generate the auth tables

```bash
npx @better-auth/cli generate --output lib/db/auth-schema.ts
npm run db:generate
npm run db:migrate
```

This creates the `user`, `session`, `account` and `verification` tables. The admin plugin adds `role`, `banned` and related columns. Now go back to `lib/db/schema.ts`, un-comment the `user` import and the two `.references(...)` lines, then generate and migrate again.

### 8.3 Create the first admin

`scripts/create-staff.ts`:

```ts
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";

const [email, name, password, role = "consultant"] = process.argv.slice(2);
if (!email || !name || !password) {
  console.error('Usage: npx tsx --env-file=.env.local scripts/create-staff.ts <email> "<name>" <password> [admin|consultant]');
  process.exit(1);
}

await auth.api.signUpEmail({ body: { email, name, password } });
await db.update(schema.user).set({ role }).where(eq(schema.user.email, email));
console.log(`Created ${role}: ${email}`);
```

Run it once, temporarily allowing sign-up for that command only:

```bash
# PowerShell
$env:ALLOW_STAFF_SIGNUP="true"; npx tsx --env-file=.env.local scripts/create-staff.ts owner@greenwayvisacenter.lk "Owner Name" "a-long-strong-password" admin; Remove-Item Env:ALLOW_STAFF_SIGNUP
```

`ALLOW_STAFF_SIGNUP` must **never** be set in Vercel. After the first admin exists, add other staff from the console's **Staff** page (§9.6).

> If imports through the `@/` alias fail under `tsx`, use relative paths in the script (`../lib/auth`).

### 8.4 Restructure the admin routes

Move the files so the login page is outside the protected layout:

```
app/admin/layout.tsx            → app/admin/(console)/layout.tsx
app/admin/page.tsx              → app/admin/(console)/page.tsx
app/admin/inquiries/page.tsx    → app/admin/(console)/inquiries/page.tsx
(new)                             app/admin/login/page.tsx
(new)                             app/admin/layout.tsx  ← tiny: metadata with robots noindex only
```

Move the `metadata` export (with `robots: { index: false }`) into the new tiny `app/admin/layout.tsx` so the login page is no-indexed too.

### 8.5 The real check: `lib/auth-guard.ts`

```ts
import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireStaff() {
  const session = await getSession();
  if (!session || session.user.banned) redirect("/admin/login");
  return session;
}

export async function requireAdmin() {
  const session = await requireStaff();
  if (session.user.role !== "admin") redirect("/admin/inquiries");
  return session;
}
```

Call `requireStaff()` at the top of:

- `app/admin/(console)/layout.tsx`, and pass `session.user.name` and `role` to the sidebar in place of the "Staff member" placeholder.
- **every** page under `(console)`, **every** admin server action, and **every** admin route handler.

A layout check alone is **not** enough. Server actions and route handlers can be called directly without the layout ever rendering, so each one must check for itself.

### 8.6 Quick redirect: `proxy.ts`

In Next.js 16, `middleware.ts` is renamed `proxy.ts`. It gives a fast redirect for visitors with no session cookie. It is a convenience, **not** security: it only checks that a cookie exists.

```ts
import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/admin/login")) return NextResponse.next();
  if (!getSessionCookie(request)) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
```

### 8.7 Login page

`app/admin/login/page.tsx`: a centred card in the Calm Passport style, reusing `Field`, `inputClass` and `Button`.

```tsx
"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
// …Field, Button, inputClass imports

export default function LoginPage() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/admin/inquiries";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const { error } = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setPending(false);
    if (error) return setError("Email or password is incorrect.");
    // Only follow same-site paths, to avoid open redirects
    router.replace(next.startsWith("/admin") ? next : "/admin/inquiries");
    router.refresh();
  }
  // …render: email, password, error alert (role="alert"), submit button
}
```

`useSearchParams` in a client page needs a `<Suspense>` boundary. Wrap the form component in one in the page.

Add a **Sign out** button in the sidebar: `authClient.signOut()`, then `router.replace("/admin/login")`.

Password reset: for a small team, an admin resets passwords from the Staff page (`authClient.admin.setUserPassword`). Self-service "forgot password" emails can come later through Better Auth's `sendResetPassword` and Resend.

### 8.8 Optional: two-factor authentication

The console holds personal data. Once staff are comfortable with logging in, enable Better Auth's `twoFactor` plugin (an authenticator app such as Google Authenticator) and require it at least for admins.

### 8.9 Check it works

- Opening `/admin/inquiries` while logged out redirects to `/admin/login`.
- A wrong password shows the error; after many tries you are rate-limited.
- A correct login shows the inbox with your name in the sidebar.
- Calling an admin server action while logged out fails (test it in §14).
- `POST /api/auth/sign-up/email` returns an error in production.

---

## 9. Phase 5: Admin console with real data

**Outcome:** staff work enquiries end to end in the console.

### 9.1 Queries: `lib/admin-queries.ts`

```ts
import "server-only";
import { and, count, desc, eq, gte, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { inquiries, inquiryEvents } from "@/lib/db/schema";
import { user } from "@/lib/db/auth-schema";

export const PAGE_SIZE = 50;

export type InboxFilters = {
  source?: "Contact" | "Eligibility" | "Booking" | "IELTS";
  status?: "New" | "Contacted" | "In progress" | "Closed";
  q?: string;
  mine?: string; // user id
  page?: number;
};

export async function listInquiries(f: InboxFilters) {
  const where: SQL[] = [];
  if (f.source) where.push(eq(inquiries.source, f.source));
  if (f.status) where.push(eq(inquiries.status, f.status));
  if (f.mine) where.push(eq(inquiries.assignedTo, f.mine));
  if (f.q) {
    const q = `%${f.q.trim()}%`;
    where.push(or(ilike(inquiries.name, q), ilike(inquiries.ref, q), ilike(inquiries.phone, q), ilike(inquiries.service, q))!);
  }
  const page = Math.max(1, f.page ?? 1);
  const filter = where.length ? and(...where) : undefined;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: inquiries.id, ref: inquiries.ref, name: inquiries.name, source: inquiries.source,
        service: inquiries.service, method: inquiries.method, status: inquiries.status,
        createdAt: inquiries.createdAt, assignedName: user.name,
      })
      .from(inquiries)
      .leftJoin(user, eq(user.id, inquiries.assignedTo))
      .where(filter)
      .orderBy(desc(inquiries.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(inquiries).where(filter),
  ]);
  return { rows, total, page };
}

export async function getInquiry(ref: string) {
  const [row] = await db.select().from(inquiries).where(eq(inquiries.ref, ref)).limit(1);
  if (!row) return null;
  const events = await db
    .select({ e: inquiryEvents, actorName: user.name })
    .from(inquiryEvents)
    .leftJoin(user, eq(user.id, inquiryEvents.actorId))
    .where(eq(inquiryEvents.inquiryId, row.id))
    .orderBy(desc(inquiryEvents.createdAt));
  const previous = await db
    .select({ ref: inquiries.ref, service: inquiries.service, createdAt: inquiries.createdAt })
    .from(inquiries)
    .where(and(eq(inquiries.phoneE164, row.phoneE164), sql`${inquiries.id} <> ${row.id}`));
  return { row, events, previous }; // `previous` = earlier enquiries from the same phone number
}

/** Start of today in Sri Lanka, as a timestamptz */
const todayColombo = sql`date_trunc('day', now() at time zone 'Asia/Colombo') at time zone 'Asia/Colombo'`;

export async function inboxKpis() {
  const [[newToday], [awaiting], [inProgress]] = await Promise.all([
    db.select({ n: count() }).from(inquiries).where(gte(inquiries.createdAt, todayColombo)),
    db.select({ n: count() }).from(inquiries).where(eq(inquiries.status, "New")),
    db.select({ n: count() }).from(inquiries).where(eq(inquiries.status, "In progress")),
  ]);
  return { newToday: newToday.n, awaiting: awaiting.n, inProgress: inProgress.n };
}
```

### 9.2 Inbox page

`app/admin/(console)/inquiries/page.tsx`:

```tsx
import { requireStaff } from "@/lib/auth-guard";
import { getInquiry, inboxKpis, listInquiries } from "@/lib/admin-queries";
import { InquiriesInbox } from "@/components/admin/inquiries-inbox";

export default async function InquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string; status?: string; q?: string; page?: string; ref?: string; mine?: string }>;
}) {
  const session = await requireStaff();
  const sp = await searchParams;
  // Validate sp with Zod before use (unknown values → undefined)
  const [list, kpis, selected] = await Promise.all([
    listInquiries({ /* parsed filters */ page: Number(sp.page) || 1, mine: sp.mine === "1" ? session.user.id : undefined }),
    inboxKpis(),
    sp.ref ? getInquiry(sp.ref) : null,
  ]);
  return <InquiriesInbox {...list} kpis={kpis} selected={selected} currentUser={session.user} />;
}
```

### 9.3 Inbox component changes

In [components/admin/inquiries-inbox.tsx](../components/admin/inquiries-inbox.tsx):

1. **Types:** import the row type from the query (`Awaited<ReturnType<typeof listInquiries>>["rows"][number]`) instead of `lib/sample-inquiries`. Then delete `lib/sample-inquiries.ts`.
2. **Filters in the URL:** tabs, the status select, search and "Assigned to me" update the query string with `router.replace(`?${params}`)`. Debounce search by about 300 ms. A link to a filtered view can then be shared, and the server does the filtering.
3. **Pagination:** "Showing 1–50 of 312", with Previous and Next links.
4. **Received column:** format `createdAt` in Sri Lankan time: `new Intl.DateTimeFormat("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })`. Show "Today, 9:12 AM" for today.
5. **KPIs:** replace the `[00]` values with **New today**, **Awaiting reply** (status New) and **In progress**. Remove "Appointments this week" and "IELTS seats left" until those features exist (§17).
6. **Detail panel:** opens when `?ref=GVC-1043` is in the URL, so the email's "Open in console" link opens it directly. It shows:
   - name, phone, email, service, preferred method, full message, eligibility answers as a two-column list, consent time
   - quick actions: **WhatsApp** (`waLink(phoneE164)`), **Call** (`tel:`), **Email** (`mailto:`)
   - status select, **Assign to** select (staff list), and **Closed reason** when the status is Closed
   - **Add note** textarea
   - timeline of `inquiry_events` ("Kasun changed status New → Contacted · 10:42 AM")
   - "Previous enquiries from this number"
7. **Sidebar:** hide the `#` links (Appointments, IELTS batches, Blog posts) until they exist. Show the real "New" count from `kpis.awaiting`.

### 9.4 Admin server actions

`app/admin/(console)/actions.ts`:

```ts
"use server";

import { revalidatePath } from "next/cache";
import { eq, isNull, and } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { inquiries, inquiryEvents } from "@/lib/db/schema";
import { requireAdmin, requireStaff } from "@/lib/auth-guard";

const statusSchema = z.object({
  id: z.uuid(),
  status: z.enum(["New", "Contacted", "In progress", "Closed"]),
  closedReason: z.string().trim().max(120).optional(),
});

export async function updateStatus(input: z.input<typeof statusSchema>) {
  const session = await requireStaff();
  const { id, status, closedReason } = statusSchema.parse(input);

  const [current] = await db.select({ status: inquiries.status }).from(inquiries).where(eq(inquiries.id, id));
  if (!current || current.status === status) return;

  await db.batch([
    db.update(inquiries)
      .set({ status, closedReason: status === "Closed" ? closedReason ?? null : null })
      .where(eq(inquiries.id, id)),
    // Record when the enquiry was first answered: useful for "average reply time"
    db.update(inquiries)
      .set({ firstContactedAt: new Date() })
      .where(and(eq(inquiries.id, id), isNull(inquiries.firstContactedAt))),
    db.insert(inquiryEvents).values({
      inquiryId: id, type: "status", fromStatus: current.status, toStatus: status, actorId: session.user.id,
    }),
  ]);
  revalidatePath("/admin/inquiries");
}

export async function addNote(input: { id: string; body: string }) {
  const session = await requireStaff();
  const { id, body } = z.object({ id: z.uuid(), body: z.string().trim().min(1).max(4000) }).parse(input);
  await db.insert(inquiryEvents).values({ inquiryId: id, type: "note", body, actorId: session.user.id });
  revalidatePath("/admin/inquiries");
}

export async function assign(input: { id: string; userId: string | null }) {
  const session = await requireStaff();
  const { id, userId } = z.object({ id: z.uuid(), userId: z.string().nullable() }).parse(input);
  await db.batch([
    db.update(inquiries).set({ assignedTo: userId }).where(eq(inquiries.id, id)),
    db.insert(inquiryEvents).values({ inquiryId: id, type: "assigned", body: userId, actorId: session.user.id }),
  ]);
  revalidatePath("/admin/inquiries");
}

/** Admin only. Used for privacy deletion requests (see §11). */
export async function deleteInquiry(input: { id: string }) {
  await requireAdmin();
  const { id } = z.object({ id: z.uuid() }).parse(input);
  await db.delete(inquiries).where(eq(inquiries.id, id)); // events cascade
  revalidatePath("/admin/inquiries");
}
```

In the UI, call these from client components with `useTransition` and update optimistically (`useOptimistic`), so changing the status feels instant.

### 9.5 CSV export (admin only)

`app/admin/(console)/inquiries/export/route.ts`:

```ts
import { desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { inquiries } from "@/lib/db/schema";
import { getSession } from "@/lib/auth-guard";

/** Escape a CSV cell, and stop spreadsheet formula injection (=, +, -, @ at the start). */
function cell(v: unknown) {
  let s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "admin") return new Response("Forbidden", { status: 403 });

  const rows = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt));
  const head = ["Ref", "Received", "Source", "Status", "Name", "Phone", "Email", "Service", "Method", "Message"];
  const lines = rows.map((r) =>
    [r.ref, r.createdAt, r.source, r.status, r.name, r.phone, r.email, r.service, r.method, r.message].map(cell).join(","),
  );
  const csv = "﻿" + [head.map(cell).join(","), ...lines].join("\r\n"); // BOM so Excel reads UTF-8 (Sinhala/Tamil names)

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="greenway-inquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
```

Exported files contain personal data. Store them only on company devices and delete them when you're done.

### 9.6 Staff page (admin only)

`app/admin/(console)/staff/page.tsx` calls `requireAdmin()`, then uses the Better Auth admin plugin to:

- list users: `auth.api.listUsers({ headers: await headers(), query: { limit: 100 } })`
- add a staff member: `authClient.admin.createUser({ email, name, password, role })`. Share the temporary password in person and ask them to change it.
- change a role: `authClient.admin.setRole`
- reset a password: `authClient.admin.setUserPassword`
- remove access: `authClient.admin.banUser` (keeps the history) or `removeUser`
- sign someone out everywhere: `authClient.admin.revokeUserSessions`

Add **Staff** to the sidebar only when `role === "admin"`.

### 9.7 Optional: simple reports

Once there's data, one page with:

- enquiries per week, split by source
- average time to first reply (`firstContactedAt - createdAt`)
- conversion: Closed with reason "Enrolled" ÷ all closed
- top services and destinations

All of this is plain SQL aggregates over the `inquiries` table.

---

## 10. Phase 6: Newsletter

**Outcome:** sign-ups are stored and confirmed by email (double opt-in), and every email has a one-click unsubscribe.

Double opt-in proves the person owns the address. It protects your sender reputation and gives you a clear record of consent.

### 10.1 Subscribe action

In `subscribeNewsletter` (`app/actions.ts`):

```ts
import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";
import { sendConfirmSubscription } from "@/lib/email";

// …after the honeypot, rate-limit and email validation checks:
const token = randomBytes(24).toString("base64url");
const [sub] = await db
  .insert(newsletterSubscribers)
  .values({ email: email.toLowerCase(), token })
  .onConflictDoUpdate({
    target: newsletterSubscribers.email,
    // Re-subscribing after unsubscribing goes back to pending; active subscribers stay active
    set: { status: sql`case when ${newsletterSubscribers.status} = 'active' then 'active'::subscriber_status else 'pending'::subscriber_status end` },
  })
  .returning();

if (sub.status === "pending") after(() => sendConfirmSubscription(sub.email, sub.token).catch(console.error));

return { status: "success" }; // same reply whether or not the address was already subscribed
```

Change the footer success message to: **"Check your inbox to confirm your subscription."**

### 10.2 Confirm and unsubscribe links

`app/newsletter/confirm/route.ts`:

```ts
import { and, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  await db
    .update(newsletterSubscribers)
    .set({ status: "active", confirmedAt: new Date() })
    .where(and(eq(newsletterSubscribers.token, token), eq(newsletterSubscribers.status, "pending")));
  return NextResponse.redirect(new URL("/?newsletter=confirmed", req.url));
}
```

`app/newsletter/unsubscribe/route.ts` follows the same pattern: set `status: "unsubscribed"` and `unsubscribedAt`. Export both `GET` (a link in the email) and `POST` (one-click unsubscribe from Gmail and Yahoo via the `List-Unsubscribe-Post` header). Redirect to `/?newsletter=unsubscribed`.

On the home page, read `?newsletter=` and show a small toast or banner: "You're subscribed" or "You've been unsubscribed".

### 10.3 Sending newsletters

Choose one approach:

- **Resend Broadcasts (recommended):** sync active subscribers to Resend's contacts (on confirm, add; on unsubscribe, remove or mark unsubscribed) and write each newsletter in Resend's editor. Resend handles the unsubscribe links and the bulk-sending rules. Check Resend's current Contacts and Broadcasts API docs when you build this.
- **Your own:** an admin "Compose" page that sends through `resend.batch.send` to active subscribers, adding `List-Unsubscribe` and `List-Unsubscribe-Post` headers with each person's token URL.

Either way, every newsletter must include the business address and an unsubscribe link.

---

## 11. Phase 7: Data retention and deletion

**Outcome:** personal data isn't kept longer than needed, and individual deletion requests take one click.

### 11.1 Daily clean-up job

`app/api/cron/retention/route.ts`:

```ts
import { and, eq, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { inquiries, newsletterSubscribers, rateLimits } from "@/lib/db/schema";

const RETENTION_YEARS = 3; // must match the Privacy Policy

export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const cutoff = sql`now() - make_interval(years => ${RETENTION_YEARS})`;

  const removed = await db
    .delete(inquiries)
    .where(and(eq(inquiries.status, "Closed"), lt(inquiries.updatedAt, cutoff)))
    .returning({ id: inquiries.id });

  // Unconfirmed sign-ups older than 30 days
  await db
    .delete(newsletterSubscribers)
    .where(and(eq(newsletterSubscribers.status, "pending"), lt(newsletterSubscribers.createdAt, sql`now() - interval '30 days'`)));

  // Rate-limit counters only matter for minutes; keep at most a day
  await db.delete(rateLimits).where(lt(rateLimits.windowStart, sql`now() - interval '1 day'`));

  console.info("[retention] deleted inquiries:", removed.length);
  return Response.json({ deleted: removed.length });
}
```

`vercel.json`:

```json
{
  "crons": [{ "path": "/api/cron/retention", "schedule": "30 20 * * *" }]
}
```

The schedule is in UTC; `30 20 * * *` is 2:00 AM in Sri Lanka. Set `CRON_SECRET` in Vercel; Vercel sends it automatically as the `Authorization` header.

Enquiries that are never closed are not deleted automatically. Ask staff to close finished enquiries, or add a second rule (for example, delete *any* enquiry with no activity for 3 years). Agree the rule with your advisor first.

### 11.2 Handling a person's request

When someone asks "what do you hold about me?" or "delete my data":

1. Search the console by their phone number or email.
2. **Access request:** export or copy their enquiries and send them, after checking it's really them (for example, reply only to the phone or email on the record).
3. **Deletion request:** an admin uses **Delete** on each enquiry and removes their newsletter subscription. Note the date in a simple log (who asked, when, when it was done) without keeping the deleted data itself.
4. Database backups age out on their own within Neon's restore window; you don't need to edit backups.

---

## 12. Privacy and data protection

Sri Lanka's **Personal Data Protection Act, No. 9 of 2022 (PDPA)** applies to the personal data these forms collect. Its provisions are coming into force in stages, so check the current position with a legal advisor before launch. This section is practical guidance, **not legal advice**.

What the system above already does:

| Principle | How it's covered |
|---|---|
| Lawful basis and consent | Consent checkbox on Contact (stored as `consent_at`); add consent wording to Eligibility (§5.9); newsletter double opt-in |
| Data minimisation | Only the fields needed to reply; no IP addresses stored; no tracking cookies |
| Purpose limitation | Enquiry data is used only to answer the enquiry; newsletter data only for the newsletter |
| Retention | Automatic clean-up (§11.1) |
| Rights of access, correction and deletion | Search, export and delete in the console (§11.2) |
| Security | Login per person, roles, HTTPS, encrypted database storage, audit timeline, no public sign-up |
| Accountability | `inquiry_events` shows who changed what and when |

**Update the Privacy Policy** ([app/(site)/privacy/page.tsx](../app/(site)/privacy/page.tsx)) before launch:

- [ ] Replace the retention placeholder with your chosen period (for example, "up to 3 years after your enquiry is closed").
- [ ] List the service providers that process data for you, and where: **Vercel** (hosting), **Neon** (database, Singapore), **Resend** (email), **Cloudflare** (bot protection).
- [ ] State that data is stored outside Sri Lanka (Singapore), with appropriate safeguards.
- [ ] Explain how to contact you for access and deletion requests.
- [ ] Mention the Turnstile security check in the cookies section.
- [ ] Replace `[Publish date]`.

Also:

- Sign each provider's **Data Processing Agreement (DPA)**. Most offer one in their dashboard or legal pages.
- Turn on **2FA** for every provider account (GitHub, Vercel, Neon, Resend, Cloudflare and your registrar).

---

## 13. Phase 8: Deployment

### 13.1 Vercel project

1. Push the repository to GitHub (a private repo).
2. Vercel → **Add New Project** → import the repo. The framework preset is detected as Next.js.
3. **Settings → Functions → Region:** choose **Singapore (`sin1`)**, the same region as the database. If they differ, every query crosses an ocean.
4. **Settings → Environment Variables:** add every variable from [§18](#18-environment-variables-reference) for **Production**. For **Preview**, use separate values: a Neon branch database, the Turnstile test keys, and a staff email that only goes to the developer.
5. Optional: install Neon through the **Vercel Marketplace**. It sets `DATABASE_URL` for you and can create a database branch for every preview deployment.

### 13.2 Migrations in production

Run migrations deliberately, not on every build:

```bash
# from your machine, pointing at production (keep this URL in a password manager, not in files)
$env:DATABASE_URL="<production pooled URL>"; npm run db:migrate
```

Order for a change that alters the database:

1. Write the migration so it is backwards-compatible (add columns; don't rename or drop in the same release).
2. Run `db:migrate` against production.
3. Deploy the code.
4. Remove old columns in a later release.

### 13.3 Domain

1. Vercel → **Settings → Domains** → add `greenwayvisacenter.lk` and `www.greenwayvisacenter.lk` (redirect `www` to the root).
2. Add the DNS records Vercel shows at your registrar.
3. Set `APP_URL` and `BETTER_AUTH_URL` to `https://greenwayvisacenter.lk`. `SITE_URL` in [lib/site.ts](../lib/site.ts) already uses this domain.
4. Add the production domain to the Turnstile site settings.

### 13.4 Backups and restore

- Neon keeps a history that allows **point-in-time restore**. Check the restore window on your plan and consider upgrading once real data exists.
- Run one restore drill before launch: restore to a new branch, check that the data is there, then delete the branch.
- Optional extra safety: a weekly `pg_dump` to company storage from a scheduled job.

### 13.5 Monitoring

- **Vercel Logs:** search for `[email]`, `[notify]` and `[retention]`.
- **Error tracking:** `@sentry/nextjs` (free tier) catches server action errors, with alerts. Turn off the session replay and PII options, or mask inputs.
- **Uptime:** a free monitor (UptimeRobot, Better Stack) checking the home page and `/contact` every few minutes, alerting staff by email or SMS.
- **A daily sanity check:** if no enquiry arrived in 3 days, send an email to the developer. This catches broken forms that "work" for visitors but save nothing.

---

## 14. Testing

### 14.1 Tools

```bash
npm install -D vitest @playwright/test
npx playwright install chromium
```

Scripts:

```json
{ "test": "vitest run", "test:e2e": "playwright test" }
```

### 14.2 Unit tests (Vitest)

- `toE164`: `"077 123 4567"`, `"+94 77 123 4567"`, `"0771234567"` → `"+94771234567"`.
- The Zod schemas in `app/actions.ts`: valid input passes; each invalid field returns the right message.
- CSV `cell()`: quotes, line breaks, and the `=SUM(...)` injection guard.

### 14.3 End-to-end tests (Playwright)

Run them against a **Neon test branch** with the Turnstile test keys and `STAFF_NOTIFY_EMAILS` set to a test inbox (or leave `RESEND_API_KEY` empty, in which case `notifyNewInquiry` should log and skip).

1. Contact form: fill in, submit, see a `GVC-` reference; the row exists in the database.
2. Contact form validation: submit empty and see the field errors.
3. Eligibility flow: complete it and get a reference.
4. Honeypot: filling `company` shows success but saves no row.
5. Admin: logged out → redirected to login; wrong password → error; log in → inbox lists the test enquiry.
6. Admin: change the status → the timeline shows the change; add a note → it appears.
7. Security: a consultant gets 403 from `/admin/inquiries/export` and can't open `/admin/staff`.
8. Newsletter: subscribe → pending row; visit the confirm link → active; unsubscribe link → unsubscribed.

### 14.4 Before every release

`npm run typecheck`, `npm test`, `npm run build`, then a manual submit on the preview deployment.

---

## 15. Security checklist

- [ ] Every admin page, server action and route handler calls `requireStaff()` or `requireAdmin()` itself.
- [ ] Every server action validates input with Zod, including IDs (`z.uuid()`).
- [ ] Public sign-up is disabled; `ALLOW_STAFF_SIGNUP` is not set in any Vercel environment.
- [ ] Only `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is exposed to the browser. All other secrets are server-only.
- [ ] `.env.local` is git-ignored, and no secret has ever been committed (run `git log -p | grep -i "re_\|postgres"` to check).
- [ ] Login redirects only to `/admin…` paths (no open redirect).
- [ ] CSV export guards against formula injection and is admin-only.
- [ ] Emails are built with React Email, which escapes input.
- [ ] Rate limiting is on for forms (`rate_limits` table) and login (Better Auth, `storage: "database"`).
- [ ] 2FA is on for all provider accounts, and ideally for console admins.
- [ ] `/admin` is no-indexed and disallowed in `robots.txt` (already done).
- [ ] Optional: security headers in `next.config.ts` (`X-Frame-Options: DENY` for `/admin`, `Referrer-Policy`, `Permissions-Policy`). If you add a Content-Security-Policy, allow `challenges.cloudflare.com` (Turnstile) and `www.google.com` (Maps embed).
- [ ] Staff leaving the company: ban their account and revoke their sessions the same day.

---

## 16. Go-live checklist

**Business**

- [ ] Domain email set up (`info@greenwayvisacenter.lk`) and the site's `contact.email` in [lib/site.ts](../lib/site.ts) updated.
- [ ] Notification recipients agreed and tested.
- [ ] Staff accounts created; each person has logged in once.
- [ ] Staff briefed: status meanings, notes, closing with a reason, handling deletion requests.
- [ ] Privacy Policy and Terms updated and reviewed (§12).

**Technical**

- [ ] All Production environment variables set in Vercel (§18).
- [ ] Migrations applied to production.
- [ ] Function region is Singapore.
- [ ] Resend domain verified; test emails land in the Inbox.
- [ ] Turnstile has the production domain.
- [ ] Cron job visible in Vercel → **Settings → Cron Jobs**.
- [ ] Backup restore drill done.
- [ ] Uptime monitor and error alerts on.
- [ ] Real end-to-end test on production: submit the Contact form, the Eligibility flow and the Newsletter form, then confirm the email arrives, the row appears in the console, and the status change works.
- [ ] Delete the test enquiries afterwards.

---

## 17. Later phases

These map to the greyed-out console links and features mentioned on the site.

| Feature | Approach | Notes |
|---|---|---|
| **Appointment booking** ("Book a free consultation") | Quickest: embed **Cal.com** (self-service booking, reminders, Google Calendar sync) and receive its webhook into `inquiries` with source `Booking`. Custom: an `appointments` table (`inquiryId`, `startsAt`, `mode: office \| online`, `consultantId`, `status`) and a slot picker. | Brings back the "Appointments this week" KPI. |
| **IELTS batches and seats** | `ielts_batches` table (`name`, `startDate`, `schedule`, `capacity`) and `ielts_enrolments`. The IELTS page and popup read the next batch and seats left from the database. | Brings back the "IELTS seats left" KPI and replaces the `[START DATE]` placeholder. |
| **Blog editing by staff** | **Built (26 Nov 2026)** without an outside CMS: table `blog_posts` (migration 0008), Admin → Blog ([app/admin/(console)/blog](../app/admin/(console)/blog)), public reads in [lib/blog-store.ts](../lib/blog-store.ts). Articles keep the `Block` shape, so `BodyBlock` renders them unchanged. | Saves call `updateTag("blog")` and revalidate the pages. |
| **WhatsApp alerts** | WhatsApp Business Cloud API template messages to staff (§7.5) | Needs Meta business verification |
| **Testimonials from the database** | A `testimonials` table managed in the console, replacing the placeholders in [lib/site.ts](../lib/site.ts) | Get written permission from each person quoted |
| **Analytics** | Vercel Web Analytics (cookie-less) or Plausible | Update the cookies section of the Privacy Policy |
| **Languages** | See [LANGUAGE-IMPLEMENTATION.md](LANGUAGE-IMPLEMENTATION.md). Store the visitor's language on each enquiry (`locale` column) so staff reply in the right language. | |

---

## 18. Environment variables reference

| Variable | Phase | Example | Exposed to browser | Notes |
|---|---|---|---|---|
| `DATABASE_URL` | 1 | `postgresql://…-pooler…/neondb?sslmode=require` | No | Use the pooled URL |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | 2 | `0x4AAAA…` | **Yes** | Test key in dev: `1x00000000000000000000AA` |
| `TURNSTILE_SECRET_KEY` | 2 | `0x4AAAA…` | No | Test key in dev: `1x0000000000000000000000000000000AA` |
| `HASH_SECRET` | 2 | 32+ random characters | No | Hashes IP addresses for rate limiting |
| `RESEND_API_KEY` | 3 | `re_…` | No | Sending-only key |
| `EMAIL_FROM` | 3 | `Greenway Visa Center <enquiries@mail.greenwayvisacenter.lk>` | No | Must use the verified domain |
| `EMAIL_REPLY_TO` | 3 | `info@greenwayvisacenter.lk` | No | |
| `STAFF_NOTIFY_EMAILS` | 3 | `info@…,manager@…` | No | Comma-separated |
| `APP_URL` | 3 | `https://greenwayvisacenter.lk` | No | Used in email links |
| `BETTER_AUTH_SECRET` | 4 | 32+ random characters | No | Changing it signs everyone out |
| `BETTER_AUTH_URL` | 4 | `https://greenwayvisacenter.lk` | No | |
| `ALLOW_STAFF_SIGNUP` | 4 | `true` | No | **Local, one-off only.** Never set it in Vercel. |
| `CRON_SECRET` | 7 | 32+ random characters | No | Vercel sends it to the cron route |

`.env.example` (committed; no real values):

```bash
DATABASE_URL=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
HASH_SECRET=
RESEND_API_KEY=
EMAIL_FROM=
EMAIL_REPLY_TO=
STAFF_NOTIFY_EMAILS=
APP_URL=http://localhost:3000
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
CRON_SECRET=
```

---

## 19. Effort and order

Estimates are for one developer who knows Next.js. "Waiting" is time spent on DNS, account approvals and staff decisions, which can run alongside the coding.

| # | Phase | Coding | Waiting | Ship on its own? |
|---|---|---|---|---|
| 0 | Decisions, accounts, business email (§2) | — | 1–3 days | — |
| 1 | Database and saving enquiries (§5) | 0.5–1 day | — | **Yes: enquiries stop being lost** |
| 2 | Spam protection (§6) | 0.5 day | — | Yes |
| 3 | Email notifications (§7) | 0.5–1 day | DNS: hours to 2 days | Yes |
| 4 | Staff login (§8) | 1 day | — | Yes |
| 5 | Admin console with real data (§9) | 2–3 days | — | Yes |
| 6 | Newsletter (§10) | 1 day | — | Yes |
| 7 | Retention and deletion (§11) | 0.5 day | Retention decision | Yes |
| 8 | Deployment and go-live (§13, §16) | 0.5–1 day | Domain DNS | — |
| — | Testing (§14) | 1–2 days, spread across phases | — | — |
| | **Total** | **about 8–11 working days** | | |

**Minimum safe launch:** Phases 1 + 2 + 3 + 8. Enquiries are saved, spam is blocked, and staff get emails; they reply from the email until the console is ready. While the console isn't protected (before Phase 4), **remove or block the `/admin` routes in production**, because the database would otherwise be exposed.

---

## 20. FAQ

**Why not a separate backend (Express, Laravel, Firebase)?**
Next.js already runs server code (server actions, route handlers) on Vercel. One project means one deployment, shared types between forms and the database, and the same validation everywhere. A separate API would only make sense if a mobile app needed it later, and route handlers can serve that too.

**Why PostgreSQL rather than Firebase or MongoDB?**
Enquiries, staff, notes and appointments are related data with clear fields. That is exactly what a relational database does well: reports, filters and joins are simple SQL. Neon's free tier and branching make it cheap and safe to test.

**Why Better Auth and not Clerk or Auth0?**
They are all fine. Better Auth stores users in **your** database, has no per-user cost, and its admin plugin gives roles and user management out of the box, which suits a small staff console. Clerk is the easiest alternative if you'd rather not manage auth at all.

**What if the database is down when someone submits?**
`saveInquiry` throws, and the form shows "We couldn't send your enquiry", keeps their details and offers the WhatsApp number. Nothing is silently lost.

**What if email is down?**
The enquiry is still saved and visible in the console. The error is logged; check Vercel Logs and the console's "New" count.

**Can staff use the console on their phones?**
Yes. The console layout is already responsive. Make sure the detail panel's WhatsApp and Call buttons are large, since staff will tap them most.

**How much will it cost?**
At launch, every service above fits in its free tier. The first likely upgrades are Neon (for a longer restore window) and Resend (if newsletters grow). Check each provider's pricing page at the time.

**Where do I start?**
[Phase 1](#5-phase-1-database-and-saving-enquiries): create the Neon project, put `DATABASE_URL` in `.env.local`, and follow §5 step by step.
