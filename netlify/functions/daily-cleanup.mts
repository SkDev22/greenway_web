/*
 * Netlify scheduled function: runs the website's daily job once a day.
 *
 * It calls /api/cron/daily (app/api/cron/daily/route.ts) with the CRON_SECRET, exactly as Vercel's cron did,
 * so the job itself lives in one place. Netlify runs schedules in UTC: 18:35 UTC = 00:05 Sri Lanka time.
 * Runs only on the published production deploy. To run it by hand: Netlify → Functions → daily-cleanup → Run now.
 */

export default async function dailyCleanup() {
  const base = (process.env.APP_URL || process.env.URL || "").replace(/\/$/, "");
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    console.error("[daily-cleanup] APP_URL (or Netlify's URL) and CRON_SECRET must be set");
    return new Response("Not configured", { status: 500 });
  }

  const res = await fetch(`${base}/api/cron/daily`, { headers: { authorization: `Bearer ${secret}` } });
  const body = await res.text();
  if (!res.ok) console.error(`[daily-cleanup] failed: ${res.status} ${body.slice(0, 300)}`);
  else console.log(`[daily-cleanup] done: ${body.slice(0, 300)}`);
  return new Response(body, { status: res.status });
}

export const config = { schedule: "35 18 * * *" };
