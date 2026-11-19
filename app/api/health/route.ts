import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

/**
 * Health check for uptime monitors (UptimeRobot, Better Stack…): 200 when the site and the
 * database respond, 503 otherwise. Reveals nothing else.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
