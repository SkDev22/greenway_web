# Demo deployment: a private copy for the owner to try

**Project:** Greenway Visa Center website and staff console
**Written:** 23 Nov 2026
**Who it's for:** the developer setting up the demo. The owner only needs the address and passwords from Step 9.

The demo is a **temporary, separate copy** of the full system (public site and staff console) on free plans, so the owner can use everything before the real launch. It is **not** the real deployment. The real site is set up later, from scratch, with [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md). See [Later: going live for real](#later-going-live-for-real).

---

## How the demo is different from the real site

The code is the same. One setting, `DEMO_MODE=1`, changes four things:

| | Demo (`DEMO_MODE=1`) | Real site (`DEMO_MODE` not set) |
|---|---|---|
| Who can open it | Anyone with the **demo password**. The browser asks for it before anything loads | Everyone |
| Search engines | Told not to index anything (header, meta tag and `robots.txt`) | Indexed normally |
| Top of every page | A thin "Demo site for review. Not for real enquiries." bar | Nothing |
| Address in links, sitemap, structured data | The demo address (`APP_URL`) | `https://greenwayvisacenter.lk` |

Three paths skip the password because machines call them: `/api/cron/daily` (Vercel's daily job, which has its own secret), `/api/health` (uptime checks), and `/media/…` (uploaded photos, which Vercel's image optimiser fetches without the password; they're public on the real site anyway).

The code is in `lib/demo.ts` and `proxy.ts`. If `DEMO_MODE=1` is set but `DEMO_PASSWORD` isn't, every page returns an error rather than opening to the public.

## What the demo costs and its limits

Everything is on free plans:

| Service | Plan | Limit that matters for the demo |
|---|---|---|
| Vercel | Hobby (free) | The free plan is meant for non-commercial use. A short private review copy is low risk, but if you want to be strictly within the terms, start Vercel's **Pro free trial** (14 days at the time of writing; check it's still offered) and do the review inside it |
| Neon | Free | Plenty for a demo. The database sleeps when idle, so the first page after a quiet spell takes a second longer |
| Resend | Free | **Without a verified domain, Resend delivers only to the email address that owns the Resend account.** See Step 3 |
| Cloudflare Turnstile | Free | None |

The address will be `https://greenway-demo.vercel.app` (or similar if that name is taken).

---

## Step 1: Accounts

You need:

- **GitHub:** the repository is already at `github.com/SkDev22/greenway_web`.
- **Vercel:** sign up at vercel.com with "Continue with GitHub" (Hobby plan).
- **Neon:** neon.tech, free plan.
- **Resend:** resend.com, free plan. Create this account **with the owner's email address** (see Step 3 for why).
- **Cloudflare:** dash.cloudflare.com, free. Only Turnstile is used; the domain does **not** need to move to Cloudflare for the demo.

## Step 2: Demo database (Neon)

1. In Neon, create a **new project** named `greenway-demo`, region **AWS Asia Pacific (Singapore)**. Don't reuse your development database, and never use this one for the real site.
2. On the project dashboard, press **Connect**, turn **Connection pooling** on, and copy the connection string. Its host contains `-pooler`.
3. On your computer, in the project folder, create a file named **`.env.demo.local`**. Git ignores it, like `.env.local`. Put in it:

   ```env
   DATABASE_URL=postgresql://…-pooler…/neondb?sslmode=require
   BETTER_AUTH_SECRET=
   BETTER_AUTH_URL=https://greenway-demo.vercel.app
   HASH_SECRET=
   ```

4. Fill in the two secrets with new random values. Run this once for each, and paste the output:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

   Use **new** values only for the demo, not your development ones and not the ones you'll use for the real site.

5. Create the tables in the demo database:

   PowerShell (VS Code's default terminal on Windows):

   ```powershell
   $env:ENV_FILE=".env.demo.local"; npm run db:migrate; Remove-Item Env:ENV_FILE
   ```

   Git Bash:

   ```bash
   ENV_FILE=.env.demo.local npm run db:migrate
   ```

   The first line of output must say **`Using the database from .env.demo.local`**. If it says `.env.local`, stop: you're about to change your development database instead.

## Step 3: Email (Resend)

Until a domain is verified, Resend can only send **to the address that owns the Resend account**, from `onboarding@resend.dev`. So the demo emails go to one inbox only. Make that the owner's, so they see what staff and visitors would receive.

1. Sign up at resend.com **with the owner's email address**, and confirm it from their inbox. Do it together with the owner, or ask them to sign up and add you to the team.
2. **API Keys → Create API key**, permission **Sending access**, name `greenway-demo`. Copy the key (`re_…`); it's shown once.

In the demo:

- **Arrives:** new-enquiry notifications to staff, the "Send me a test email" button (Admin → System), and visitor auto-replies or newsletter confirmations when the owner fills a form **with their own email address**.
- **Doesn't arrive:** emails to any other address. Resend rejects them. The enquiry is still saved and shows in the console, so nothing breaks.

## Step 4: Bot protection (Cloudflare Turnstile)

1. In Cloudflare: **Turnstile → Add widget**. Name `Greenway demo`, hostname **`greenway-demo.vercel.app`**, mode **Managed**.
2. Copy the **Site key** and the **Secret key**.

(Shortcut: Cloudflare's test keys in `.env.example` also work on any address, but the widget then says "for testing only", which looks odd to the owner.)

## Step 5: Create the Vercel project

1. In Vercel: **Add New… → Project**, import **`greenway_web`** from GitHub.
2. **Project name: `greenway-demo`**. This sets the address `greenway-demo.vercel.app`. If Vercel says the name is taken, pick another and use that address everywhere below (Steps 2, 4 and 6).
3. Framework is detected as Next.js. Leave the build settings alone.
4. Before pressing Deploy, open **Environment Variables** and add everything in Step 6.

## Step 6: Environment variables

Add each one for the **Production** environment:

| Name | Value |
|---|---|
| `DATABASE_URL` | Same as in `.env.demo.local` (Step 2) |
| `BETTER_AUTH_SECRET` | Same as in `.env.demo.local` |
| `HASH_SECRET` | Same as in `.env.demo.local` |
| `BETTER_AUTH_URL` | `https://greenway-demo.vercel.app` |
| `APP_URL` | `https://greenway-demo.vercel.app` |
| `CRON_SECRET` | A new random value (same command as Step 2) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key (Step 4) |
| `TURNSTILE_SECRET_KEY` | Turnstile secret key (Step 4) |
| `RESEND_API_KEY` | `re_…` (Step 3) |
| `EMAIL_FROM` | `Greenway Visa Center <onboarding@resend.dev>` |
| `STAFF_NOTIFY_EMAILS` | The owner's email (the Resend account address) |
| `DEMO_MODE` | `1` |
| `DEMO_PASSWORD` | A password to share with the owner, e.g. three random words. Not a password used anywhere else |

Leave `EMAIL_REPLY_TO` unset.

Then press **Deploy**. It takes 2–4 minutes.

**If you change a variable later, redeploy** (Deployments → latest → ⋯ → Redeploy). Some values are built into the pages, so a change only takes effect after a new build.

## Step 7: Check it works

1. Open `https://greenway-demo.vercel.app`. The browser asks for a username and password. Type anything as the username (e.g. `demo`) and the `DEMO_PASSWORD`.
2. The demo bar shows at the top, and the home page looks right.
3. `https://greenway-demo.vercel.app/api/health` shows `{"ok":true}`, which means the site can reach the database.
4. Vercel → project → **Settings → Cron Jobs** lists `/api/cron/daily`. On the free plan it runs once a day, at some point within the scheduled hour.

**Use only the main address.** Vercel also creates long per-deployment addresses (`greenway-demo-abc123-….vercel.app`). Staff sign-in refuses those on purpose, because they don't match `BETTER_AUTH_URL`.

## Step 8: Create the owner's console account

On your computer, using the demo database:

```bash
npx tsx --env-file=.env.demo.local scripts/create-super-admin.ts create owner@example.com "Owner's Name"
```

Use the owner's real email address. The script prints a **temporary password** once. Copy it.

You can create a super admin for yourself the same way, so you can help without using the owner's account.

## Step 9: Send the owner the details

Send these in two separate messages (e.g. the address by email, the passwords by WhatsApp):

- Address: `https://greenway-demo.vercel.app`
- Demo password (for the browser prompt; the username can be anything): the `DEMO_PASSWORD`
- Console: `https://greenway-demo.vercel.app/admin`, their email, and the temporary password

Tell them:

- On first sign-in they choose their own password and set up **two-factor**. They need an authenticator app on their phone, such as Google Authenticator or Microsoft Authenticator. They should keep the backup codes it shows.
- Console sign-ins end at **midnight Sri Lanka time** every day, by design.
- Everything is a demo. Enquiries they submit and staff they add are test data and will be deleted.

### What to ask the owner to try

1. Browse the site on a computer **and** a phone.
2. Send an enquiry from the Contact page with their own email, and check the staff notification and the auto-reply arrive.
3. Try the eligibility check, and sign up for the newsletter (the confirmation email arrives).
4. In the console: open the enquiry, change its status, add a note.
5. Site settings: change the opening hours or phone number and see the site update.
6. Promotions: create a popup or banner. Website content: add an FAQ, a team member with a photo, a testimonial.
7. IELTS batches: create a batch and see it on the IELTS page and the contact form.
8. Staff: add a consultant (with an address that can receive email), sign in as them, and see what they can and can't do.
9. Admin → System: press **Send me a test email**.

Collect their feedback, and anything they want changed, before the real launch.

## If sign-in shows a "security check" message

The console sign-in runs Cloudflare Turnstile invisibly. If it fails, the message ends with a code that tells you what to fix:

| Message ends with | Cause | Fix |
|---|---|---|
| `(MISSING_RESPONSE)` | The page was built without `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Usually the variable was added after the first deploy, or not ticked for **Production** | Check the variable in Vercel, then **Redeploy**. This key is built into the page, so saving it isn't enough |
| `Cloudflare error 110200` | The site's address isn't in the Turnstile widget's hostname list | Cloudflare → Turnstile → the widget → add the exact address (e.g. `greenway-demo.vercel.app`, no `https://`) |
| `Cloudflare error 110100` or `110110` | The site key is wrong, often swapped with the secret key | Copy the **Site key** again into `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, then Redeploy |
| `(VERIFICATION_FAILED: check TURNSTILE_SECRET_KEY)` | The secret key is wrong, or belongs to a different widget | Copy the **Secret key** again into `TURNSTILE_SECRET_KEY`, then Redeploy |
| Another `Cloudflare error …` | Cloudflare couldn't check the browser (privacy extensions, an old browser) | Refresh; try another browser or turn off ad blockers for the site |
| "still running" | You pressed Sign in within a second of opening the page | Wait a moment and press again |
| `(INVALID_ORIGIN …)` | The address in the browser isn't `BETTER_AUTH_URL`: a per-deployment link, or the variable was changed without redeploying | Use the main address. Check `BETTER_AUTH_URL` and `APP_URL` match it exactly (`https://…`, no trailing `/`), then **Redeploy** |

## Keeping the demo up to date

The demo project deploys automatically whenever `main` is pushed to GitHub. If a change includes a new database migration, run Step 2.5 again **before** pushing.

---

## Moving the demo to Netlify (recommended before launch)

The real site will run on **Netlify's free plan** (DEPLOYMENT-GUIDE Step 6), not Vercel. Moving the demo to Netlify first tests everything on the real host (the build, the middleware, demo mode, forms, uploads, the daily job) before customers depend on it. The demo keeps its database, Resend key and secrets; only the host changes.

1. **Netlify:** sign up with the business email (free plan) → **Add new project → Import an existing project → GitHub** → choose the repository. Leave the build settings from `netlify.toml`.
2. Before the first deploy, add the **same environment variables** as the Vercel demo (Step 6), with two changes:
   - `BETTER_AUTH_URL` and `APP_URL`: `https://<demo-name>.netlify.app` (after step 3, use the exact address Netlify shows).
   - Keep `DEMO_MODE=1` and `DEMO_PASSWORD`.
3. **Deploys → Trigger deploy.** Then **Project configuration → Change project name** to e.g. `greenway-demo`, and correct `BETTER_AUTH_URL` and `APP_URL` if the address changed (then **Trigger deploy** again).
4. **Turnstile:** add the `….netlify.app` hostname to the demo widget (Step 4).
5. **Check:** the password prompt appears; the site, a destination video and the blog work; staff sign-in works; an enquiry arrives by email; an image uploads in the console; **Logs → Functions → daily-cleanup → Run now** succeeds and the System page shows the run.
6. When it all works, send the owner the new address, and delete the Vercel demo project.

Netlify's build log shows a notice that the `middleware` file convention is deprecated: that's expected (see the comment at the top of `middleware.ts`).

---

## Later: going live for real

The real site is a **new, separate setup**. Nothing from the demo is reused, except the code:

| | Demo | Real |
|---|---|---|
| Hosting | `greenway-demo` project (Vercel Hobby, or Netlify after moving it) | New **Netlify** project, free plan, owned by the business |
| Database | Neon `greenway-demo` (Singapore) | New Neon project `greenway-production`, **US East (Ohio)** |
| Secrets (`BETTER_AUTH_SECRET`, `HASH_SECRET`, `CRON_SECRET`) | Demo values | **New** values. Never copy the demo ones |
| Email | `onboarding@resend.dev`, owner's inbox only | Verified `mail.greenwayvisacenter.lk` (Resend under the business email) |
| Turnstile | Widget for `greenway-demo.vercel.app` | New widget for `greenwayvisacenter.lk` |
| `DEMO_MODE`, `DEMO_PASSWORD` | Set | **Not set** (leave them out entirely) |
| Address | `greenway-demo.vercel.app` | `greenwayvisacenter.lk` |

Follow [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md) and the to-do list in [SYSTEM-GUIDE.md §2](SYSTEM-GUIDE.md) for the real launch.

**Content the owner enters in the demo doesn't move over by itself.** Settings, FAQs, team members, testimonials, promotions, IELTS batches, the eligibility check and uploaded photos can be copied to the real database by the developer before launch, if the owner wants to keep them. Enquiries, subscribers, staff accounts and the activity log are never copied: they're test data.

**After the real site is live,** delete the demo: the `greenway-demo` hosting project (Vercel or Netlify), the Neon project `greenway-demo`, the demo Resend API key, the demo Turnstile widget, and `.env.demo.local` on your computer.
