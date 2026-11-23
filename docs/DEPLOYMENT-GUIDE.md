# Deployment and launch guide

**Project:** Greenway Visa Center website and staff console
**Status (19 Nov 2026):** all development phases (1–8) are built and tested locally. **Deployment is on hold** until the business email address and the paid accounts are ready.
**Who this is for:** whoever puts the site live (the developer), and the owner who sets up the accounts. Owner-only steps are marked **[Owner]**.
**How everything works** (deployment, database, images, staff sessions, security, email) and the full to-do list: [SYSTEM-GUIDE.md](SYSTEM-GUIDE.md).
**Demo first?** A private copy for the owner to try on free plans is set up separately: [DEMO-DEPLOYMENT.md](DEMO-DEPLOYMENT.md). The real deployment below is a new setup: **never set `DEMO_MODE` or `DEMO_PASSWORD` here**, and don't reuse the demo's database or secrets.

Prices below are approximate and change often. Check each provider's pricing page before signing up.

---

## Contents

1. [What's left before launch, at a glance](#1-whats-left-before-launch-at-a-glance)
2. [Accounts and subscriptions](#2-accounts-and-subscriptions)
3. [Step 1: Business email](#step-1-business-email-owner)
4. [Step 2: Domain and DNS](#step-2-domain-and-dns)
5. [Step 3: Production database](#step-3-production-database)
6. [Step 4: Email sending (Resend)](#step-4-email-sending-resend)
7. [Step 5: Bot protection (Cloudflare Turnstile)](#step-5-bot-protection-cloudflare-turnstile)
8. [Step 6: Hosting (Vercel)](#step-6-hosting-vercel)
9. [Step 7: First-time setup on the live site](#step-7-first-time-setup-on-the-live-site)
10. [Step 8: Go-live checks](#step-8-go-live-checks)
11. [Step 9: After launch](#step-9-after-launch)
12. [Content and business tasks still open](#content-and-business-tasks-still-open)
13. [Future features (not built)](#future-features-not-built)
14. [Environment variables reference](#environment-variables-reference)
15. [Useful commands](#useful-commands)
16. [Troubleshooting](#troubleshooting)

---

## 1. What's left before launch, at a glance

| # | Task | Who | Time |
|---|---|---|---|
| 1 | Business email (e.g. `info@greenwayvisacenter.lk`) | Owner | 1 day (DNS) |
| 2 | Paid accounts: Vercel Pro (and optionally Neon, Resend paid plans) | Owner | 1 hour |
| 3 | Domain DNS (move to Cloudflare, recommended) | Developer + owner | 1–2 days (DNS) |
| 4 | Production database (fresh, separate from development) | Developer | 30 min |
| 5 | Resend: verify the domain for sending | Developer | 1 hour + DNS wait |
| 6 | Cloudflare Turnstile: real keys | Developer | 15 min |
| 7 | Vercel: project, settings, domain | Developer | 1–2 hours |
| 8 | Create the super admin; enter real content in the console | Developer + staff | Half a day |
| 9 | Go-live checks | Developer + owner | 2 hours |
| 10 | Legal review of the Privacy Policy and Terms | Owner + adviser | Varies |

Nothing in the code needs to change for launch. Everything is configuration and content.

---

## 2. Accounts and subscriptions

**Rule:** create every account with the **business email** (not a personal one), turn on **two-factor authentication**, store the logins in a password manager, and give at least two trusted people access. The development accounts made with a personal email can be moved over later (see [docs/BACKEND-PLAN.md §9.1](BACKEND-PLAN.md)).

| Service | What it's for | Free plan enough? | Paid plan (approx.) | Needed for launch |
|---|---|---|---|---|
| **Business email**: Google Workspace or Zoho Mail | `info@…` inbox; account owner for everything else | Zoho Mail has a small free plan; Google Workspace has none | Google Workspace Business Starter ≈ USD 7/user/month · Zoho Mail Lite ≈ USD 1–2/user/month | ✅ Yes |
| **Domain** `greenwayvisacenter.lk` | The website address | — | Annual fee from the .lk registrar (you already have or will buy it) | ✅ Yes |
| **GitHub** | Stores the code; Vercel deploys from it | ✅ Free (private repositories included) | — | ✅ Yes |
| **Vercel** | Hosting, daily job, logs | ❌ The free **Hobby** plan is for **personal, non-commercial** use only | **Pro ≈ USD 20/month per team member** (one member is enough) | ✅ Yes |
| **Neon** | PostgreSQL database (Singapore) | ✅ Works at launch (small site) | Launch plan ≈ USD 19/month (more storage, longer restore window) | ✅ Free to start |
| **Resend** | Sends all emails (alerts, confirmations, newsletter confirmations) | ✅ ~3,000 emails/month, 100/day, 1 domain | Pro ≈ USD 20/month; marketing broadcasts priced separately | ✅ Free to start |
| **Cloudflare** | DNS, Turnstile bot check, optional Cloudflare Access for the console | ✅ Free | — | ✅ Free |
| **Uptime monitor**: UptimeRobot or Better Stack | Alerts you if the site goes down | ✅ Free | — | Recommended |
| **Sentry** (optional) | Emails you about errors on the site | ✅ Free developer plan | — | Optional |
| **Google Search Console** | Get the site into Google; see search performance | ✅ Free | — | Recommended |

**Expected monthly cost at launch:** about **USD 20–30** (Vercel Pro plus business email), plus the yearly domain fee. Upgrade Neon or Resend only if the site outgrows the free plans.

---

## Step 1: Business email [Owner]

1. Choose Google Workspace or Zoho Mail and sign up with `greenwayvisacenter.lk`.
2. Add the DNS records they show you (MX, SPF, and DKIM if offered). If you move DNS to Cloudflare (Step 2), add them there.
3. Create at least:
   - `info@greenwayvisacenter.lk`: the public address and shared enquiry inbox
   - a personal address for the owner and each staff member who signs in to the console
4. Use the business email to create or take over the GitHub, Vercel, Neon, Resend and Cloudflare accounts.

---

## Step 2: Domain and DNS

**Recommended:** manage DNS in **Cloudflare** (free). It's where Turnstile lives, it's quick to edit, and it allows **Cloudflare Access** for the staff console later.

1. Cloudflare → **Add a site** → `greenwayvisacenter.lk` → Free plan.
2. Cloudflare lists your existing DNS records. Check that the email records from Step 1 are there.
3. At your `.lk` registrar, change the **nameservers** to the two Cloudflare gives you. This can take a few hours to two days.
4. Later steps add records here for Vercel (Step 6) and Resend (Step 4).

> When adding the Vercel records in Cloudflare, set them to **DNS only (grey cloud)**, not proxied. Vercel handles HTTPS itself, and proxying through Cloudflare can cause redirect loops.

---

## Step 3: Production database

Development currently uses the Neon database in `.env.local`, which contains **test data** (sample enquiries, your test batches, your developer account). Production should start **clean**.

1. Neon → **New project** → name `greenway-production` → region **AWS Asia Pacific (Singapore)**.
2. Copy the **pooled** connection string (the host contains `-pooler`). Keep it in your password manager. **Never commit it, and never paste it in chat.**
3. Create all the tables on it from your computer (PowerShell):
   ```powershell
   $env:DATABASE_URL="<production pooled connection string>"; npm run db:migrate; Remove-Item Env:DATABASE_URL
   ```
   Expect `migrations applied successfully!`.
4. Keep using the existing database for development. Never point your local `.env.local` at production.
5. **Backups:** Neon keeps a restore history. Once there's real data, upgrade to a paid plan if you want a longer restore window, and do one **restore drill**: restore to a new branch, check the data, then delete the branch.

**Changing the database later:** edit `lib/db/schema.ts` → `npm run db:generate` → review the SQL in `drizzle/` → `npm run db:migrate` against development → test → commit → run `db:migrate` against **production before** deploying the new code.

---

## Step 4: Email sending (Resend)

1. Resend → **Domains → Add domain** → use a subdomain: **`mail.greenwayvisacenter.lk`**. This keeps any sending problems away from your main inbox's reputation.
2. Add the DNS records Resend shows (in Cloudflare, **DNS only**). Wait until Resend says **Verified**.
3. Add a DMARC record if your email provider didn't:
   `_dmarc.greenwayvisacenter.lk  TXT  "v=DMARC1; p=none; rua=mailto:info@greenwayvisacenter.lk"`
   (After a few weeks of correct sending, change `p=none` to `p=quarantine`.)
4. **API Keys → Create** with **Sending access** only. Store it for Step 6 as `RESEND_API_KEY`.
5. The production sender will be `EMAIL_FROM="Greenway Visa Center <enquiries@mail.greenwayvisacenter.lk>"`.

> Until the domain is verified, Resend's test sender only delivers to the Resend account owner, so visitors would get no confirmation emails. **Don't launch before this step is done.**

> **Daily limit:** Resend's free plan sends 100 emails a day. Each enquiry uses 1–2 (staff alert + confirmation), so about 50 enquiries in one day reaches it. Upgrade before a big ad campaign. After deploying, check delivery with **System → Send me a test email**.

---

## Step 5: Bot protection (Cloudflare Turnstile)

1. Cloudflare → **Turnstile → Add widget** → name `Greenway website` → hostnames `greenwayvisacenter.lk` and `www.greenwayvisacenter.lk` (add your `…vercel.app` address too, for testing) → **Managed** mode.
2. Copy the **site key** and **secret key** for Step 6.

These protect the contact form, the eligibility check and the staff login. Development uses Cloudflare's public **test** keys, which always pass. **Production must use the real keys.**

---

## Step 6: Hosting (Vercel)

1. Push the code to a **private GitHub repository** owned by the business, and give the developer access.
2. Vercel (Pro plan) → **Add New → Project** → import the repository. The framework preset is detected as **Next.js**; leave the build settings as they are.
3. **Region:** `vercel.json` already sets functions to **Singapore (`sin1`)**, next to the database. Check this in Project → Settings → Functions.
4. **Environment variables** (Project → Settings → Environment Variables → **Production**). Generate the random secrets with:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`

   | Variable | Production value |
   |---|---|
   | `DATABASE_URL` | Production pooled connection string (Step 3) |
   | `BETTER_AUTH_SECRET` | New random secret (not the development one) |
   | `BETTER_AUTH_URL` | `https://greenwayvisacenter.lk` |
   | `APP_URL` | `https://greenwayvisacenter.lk` |
   | `HASH_SECRET` | New random secret |
   | `CRON_SECRET` | New random secret (Vercel sends it to the daily job) |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Real site key (Step 5) |
   | `TURNSTILE_SECRET_KEY` | Real secret key (Step 5) |
   | `RESEND_API_KEY` | Sending key (Step 4) |
   | `EMAIL_FROM` | `Greenway Visa Center <enquiries@mail.greenwayvisacenter.lk>` |
   | `EMAIL_REPLY_TO` | `info@greenwayvisacenter.lk` |
   | `STAFF_NOTIFY_EMAILS` | Optional fallback. Normally set recipients in Admin → Site settings → Notifications. |

   **Never set `ALLOW_STAFF_SIGNUP`** in Vercel; it isn't used any more, and staff are added from the console.
5. **Deploy.** When it finishes, open the `…vercel.app` address to check the site loads.
6. **Domain:** Project → Settings → **Domains** → add `greenwayvisacenter.lk` and `www.greenwayvisacenter.lk` (redirect `www` to the main domain). Add the DNS records Vercel shows in Cloudflare (**DNS only**). HTTPS is set up automatically.
7. **Daily job:** `vercel.json` schedules `/api/cron/daily` at **00:05 Sri Lanka time**. Check Project → Settings → **Cron Jobs**. It runs the privacy clean-up and refreshes date-based content.
8. **Preview deployments** (optional): to test changes safely, create a Neon **branch** for previews and set `DATABASE_URL` for the **Preview** environment to that branch, with the Turnstile test keys and no `RESEND_API_KEY`.

---

## Step 7: First-time setup on the live site

1. **Create the super admin** from your computer, pointing at production:
   ```powershell
   $env:DATABASE_URL="<production pooled connection string>"; npx tsx --env-file=.env.local scripts/create-super-admin.ts create owner@greenwayvisacenter.lk "Owner Name"; Remove-Item Env:DATABASE_URL
   ```
   It prints a temporary password **once**. (The `$env:DATABASE_URL` set first takes priority over `.env.local`.)
2. Sign in at `https://greenwayvisacenter.lk/admin`, set your own password, and turn on **two-factor authentication**. **Save the backup codes.**
3. **Staff** → add each staff member with the right role (Admin, Consultant or Content editor). Give them their temporary password in person.
4. **Site settings:** check the contact details, opening hours and social links. Until this is saved, the site shows the defaults in `lib/settings/schema.ts` (public email `info@greenwayvisacenter.lk`). Make sure that inbox exists, or save the real address now. **Notifications** → add `info@…` and the office manager.
5. **IELTS batches:** add real batches with the correct start dates.
6. **Eligibility check:** press **Publish** once with the note "Original form" (so you can always roll back to it), then add the nursing questions and results from your consultants. Preview, then publish.
7. **Promotions:** "Start from the current popup", check it, and set the frequency (once a day is recommended).
8. **Website content:** "Copy the built-in FAQs here" and edit them; add **team** members and **testimonials** (with written permission).
9. **System:** every health check should be **OK** (green). Check the retention period with your legal adviser.

---

## Step 8: Go-live checks

Do these on the live domain, on a computer **and** a phone.

**Visitor side**
- [ ] Home, About, Services, Destinations, Blog and Contact pages load; no `[placeholder]` text remains anywhere.
- [ ] Contact form sends → reference shown → **staff alert email arrives** in the shared inbox → **confirmation email** arrives at the visitor's address (use a personal Gmail to test). Check that neither lands in Spam.
- [ ] Eligibility check → result shown → the enquiry appears in the console with its answers.
- [ ] Newsletter sign-up → confirmation email → "Yes, subscribe me" → shows as Subscribed in the console. Unsubscribe link works.
- [ ] The IELTS popup appears as configured; the top banner (if any) shows and can be closed.
- [ ] WhatsApp, Call and map buttons open the right number and place.
- [ ] `https://greenwayvisacenter.lk/robots.txt` and `/sitemap.xml` load; `/api/health` shows `{"ok":true}`.

**Staff side**
- [ ] Every staff member can sign in; Admins have two-factor turned on.
- [ ] Change an enquiry's status, add a note, export CSV (Admin).
- [ ] Register an IELTS student; the website's "seats left" goes down.
- [ ] Change a setting (e.g. opening hours); the website updates within seconds.
- [ ] **System** page: all checks OK, and "Daily clean-up job" shows a recent run (the morning after launch).

**Clean-up after testing:** delete your test enquiries (Inquiries → Delete), test subscribers (Newsletter → Remove) and any test batches.

---

## Step 9: After launch

| Task | How | When |
|---|---|---|
| **Uptime monitor** | UptimeRobot / Better Stack: check `https://greenwayvisacenter.lk/api/health` every 5 minutes, and alert the owner and developer by email/SMS | Launch day |
| **Google Search Console** | Add the domain, verify via DNS (Cloudflare), submit `sitemap.xml` | Launch day |
| **Google Business Profile** | Set the website link to the new site | Launch day |
| **Cloudflare Access** (recommended) | Zero Trust → Access → protect `greenwayvisacenter.lk/admin*`; allow the staff email addresses; one-time email code. Strangers then can't even see the login page. | First week |
| **Sentry** (optional) | Add `@sentry/nextjs` for error alerts | When convenient |
| **Backups drill** | Neon: restore to a branch, check, delete | First month, then every 6 months |
| **Weekly** | Glance at Activity log → Sign-ins & security; check the System page is green | Every week |
| **Move remaining accounts** | Transfer any development accounts from personal to business email (BACKEND-PLAN §9.1) | First month |

---

## Content and business tasks still open

These are content and business decisions, not code. Most are done in the console after launch.

| Item | Where | Notes |
|---|---|---|
| **Terms: fees and refunds** | `app/(site)/terms/page.tsx` (shows `[Add details of your fee and refund terms.]`) | Needs your real terms; a developer edits the text |
| **Legal review** of the Privacy Policy and Terms | `/privacy`, `/terms` | Check against Sri Lanka's PDPA No. 9 of 2022; then update the dates in `lib/legal.ts` |
| **About page: founding year / director message** | `app/(site)/about/page.tsx` (shows `[Add your founding year, a milestone…]`) | Send the text; a developer adds it |
| **Team members and photos** | Console → Website content → Team | Section hidden until added |
| **Testimonials** | Console → Website content → Testimonials | Real words, with written permission |
| **Nursing questions and rules** | Console → Eligibility check | Criteria must come from your consultants (see ELIGIBILITY-BUILDER-GUIDE.md) |
| **Budget amounts** in the eligibility check | Console → Eligibility check → Budget question | Placeholders "Up to LKR 5 million / 5 million or more" |
| **IELTS batch dates** | Console → IELTS batches | "January weekend batch" currently starts 17 Nov 2026 (the form's default date); fix or delete it |
| **Destination photos** | South Korea, Austria and all tourist countries (Dubai, Malaysia, India, Vietnam, China, Thailand, Turkey, Egypt, Philippines) show a placeholder | Send real or licensed photos (landscape, at least 1600 px wide); a developer adds them in `lib/site.ts` |
| **Social preview image** | `app/opengraph-image.tsx` | Check how links look when shared on WhatsApp/Facebook |
| **Retention period** | Console → System | Default 3 years; confirm with your adviser |

---

## Future features (not built)

| Feature | Plan / notes |
|---|---|
| Sinhala and Tamil versions | [LANGUAGE-IMPLEMENTATION.md](LANGUAGE-IMPLEMENTATION.md) |
| Blog editing in the console | BACKEND-PLAN §8, Phase 9 (optional) |
| Online appointment booking | Cal.com embed or custom; BACKEND-PLAN §10 |
| Instant WhatsApp alerts to staff | WhatsApp Business Cloud API (needs Meta business verification) |
| Sending newsletters from the console | For now: export subscribers → Resend Broadcasts. `listUnsubscribeHeaders()` in `lib/newsletter.ts` is ready for one-click unsubscribe. |
| Visitor analytics | Vercel Web Analytics or Plausible (update the Privacy Policy's cookies section) |

---

## Environment variables reference

| Variable | Used for | Required in production |
|---|---|---|
| `DATABASE_URL` | Neon database (pooled) | ✅ |
| `BETTER_AUTH_SECRET` | Signs staff sessions and encrypts two-factor secrets. **Never change it after launch**: it signs everyone out and breaks every staff member's two-factor (each would need a 2FA reset). | ✅ |
| `BETTER_AUTH_URL` | Site address for staff login | ✅ |
| `APP_URL` | Links in emails | ✅ |
| `HASH_SECRET` | Hashes IP addresses for rate limiting | ✅ |
| `CRON_SECRET` | Protects the daily job | ✅ |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Bot check (shown in the browser) | ✅ (real key) |
| `TURNSTILE_SECRET_KEY` | Bot check (server) | ✅ (real key) |
| `RESEND_API_KEY` | Sending email | ✅ |
| `EMAIL_FROM` | Sender address on the verified domain | ✅ |
| `EMAIL_REPLY_TO` | Where replies go | Recommended |
| `STAFF_NOTIFY_EMAILS` | Fallback alert recipients | Optional |

The file `.env.example` lists them all, with comments. `.env.local` (development values) is git-ignored and must never be committed.

---

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Run the site locally at http://localhost:3000 |
| `npm run build` | Production build (run before every deployment) |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (eligibility rules, phone numbers, hours, IELTS wording, staff session times) |
| `npm run db:generate` | Create a migration after changing `lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to the database in `DATABASE_URL` |
| `npm run db:studio` | Browse the database in your browser |
| `npx tsx --env-file=.env.local scripts/create-super-admin.ts create <email> "<name>"` | Create a super admin |
| `… reset-password <email>` | Locked out: new temporary password |
| `… reset-2fa <email>` | Lost the authenticator phone: turn off two-factor (they set it up again) |

---

## Troubleshooting

| Problem | Check |
|---|---|
| Image upload fails or says "too large" | Vercel accepts at most 4.5 MB per request, so the server allows 4 MB. The console shrinks bigger photos before uploading; if that still fails (an old browser, or an unusual file), resize or screenshot the photo first. Raising `bodySizeLimit` in `next.config.ts` doesn't help on Vercel. |
| No staff alert emails | System page → Email and Enquiry alerts. Is the Resend domain verified? Are recipients set in Site settings → Notifications? Check Resend → Emails for errors. |
| Visitors don't get confirmation emails | The Resend domain must be verified, and `EMAIL_FROM` must use it |
| "The security check didn't complete" on forms | Is the Turnstile widget's hostname list missing the domain? Are the real keys in Vercel? |
| Staff sign-in shows a security-check message with a code | The code says what's wrong: `MISSING_RESPONSE` = site key missing from the build (set it, then redeploy); Cloudflare error `110200` = domain not in the widget's hostname list; `110100`/`110110` = wrong site key; `VERIFICATION_FAILED` = wrong `TURNSTILE_SECRET_KEY`. Full table: [DEMO-DEPLOYMENT.md](DEMO-DEPLOYMENT.md#if-sign-in-shows-a-security-check-message) |
| Staff can't sign in: "Too many attempts" | Login rate limit; wait a minute |
| Locked out completely | `reset-password` / `reset-2fa` script against production (Useful commands) |
| A change made directly in the database doesn't show | Console → System → **Clear website cache** |
| Forms say they're paused | System → Maintenance mode is on; turn it off |
| Daily job not running | Vercel → Cron Jobs; is `CRON_SECRET` set? System page shows the last run |
| Site down | Uptime alert → Vercel deployment logs → `/api/health` (database reachable?) → Neon status |
