import { revalidatePath, revalidateTag } from "next/cache";
import { runCleanup } from "@/lib/cleanup";
import { CACHE_TAGS } from "@/lib/settings";

/**
 * Daily job, 00:05 Sri Lanka time. Called with "Authorization: Bearer <CRON_SECRET>" by the host
 * (Netlify: netlify/functions/daily-cleanup.mts; Vercel: vercel.json → crons). It:
 *   1. runs the privacy clean-up (lib/cleanup.ts)
 *   2. refreshes date-based content (closures, IELTS batches, scheduled promotions) so the
 *      website switches at midnight instead of within the hour
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response("CRON_SECRET is not set", { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });

  try {
    const report = await runCleanup({ actorId: null, via: "cron" });
    for (const tag of [CACHE_TAGS.closures, CACHE_TAGS.ielts, CACHE_TAGS.promotions]) revalidateTag(tag, { expire: 0 });
    revalidatePath("/", "layout");
    return Response.json({ ok: true, report });
  } catch (e) {
    console.error("[cron] daily job failed", e);
    return Response.json({ ok: false }, { status: 500 });
  }
}
