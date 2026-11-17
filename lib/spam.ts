import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { rateLimits } from "@/lib/db/schema";

/*
 * Spam protection for public forms (docs/BACKEND-PLAN.md §8, Phase 1):
 *   1. honeypot field   – checked in the server actions
 *   2. rate limit       – allowRequest(), a fixed-window counter in Postgres
 *   3. Turnstile        – verifyTurnstile(), Cloudflare's bot check
 */

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/* ---------- Rate limiting ---------- */

const WINDOW_MS = 10 * 60 * 1000; // 10-minute windows
const LIMITS = { enquiry: 5, eligibility: 5, newsletter: 5 } as const;

let warnedHashSecret = false;
function hashSecret() {
  const secret = process.env.HASH_SECRET;
  if (secret) return secret;
  if (!warnedHashSecret) {
    console.warn("[spam] HASH_SECRET is not set; using a built-in value. Set it in production.");
    warnedHashSecret = true;
  }
  return "greenway-dev-hash-secret";
}

/** True if this IP may submit `form` again. Stores only a one-way hash of the IP. */
export async function allowRequest(form: keyof typeof LIMITS, ip: string): Promise<boolean> {
  const ipHash = createHmac("sha256", hashSecret()).update(ip).digest("hex").slice(0, 32);
  const windowStart = new Date(Math.floor(Date.now() / WINDOW_MS) * WINDOW_MS);

  const [row] = await db
    .insert(rateLimits)
    .values({ key: `${form}:${ipHash}`, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });

  return row.count <= LIMITS[form];
}

/* ---------- Cloudflare Turnstile ---------- */

/** Turnstile is on when both keys are set (use Cloudflare's test keys in development). */
export function turnstileEnabled() {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

let warnedTurnstile = false;

export async function verifyTurnstile(token: string | null | undefined, ip?: string): Promise<boolean> {
  if (!turnstileEnabled()) {
    if (!warnedTurnstile) {
      console.warn("[spam] Turnstile keys are not set; skipping the bot check.");
      warnedTurnstile = true;
    }
    return true;
  }
  if (!token) return false;

  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
  if (ip && ip !== "unknown") body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { success: boolean; "error-codes"?: string[] };
    if (!data.success) console.info("[spam] Turnstile rejected:", data["error-codes"]);
    return data.success === true;
  } catch (e) {
    console.error("[spam] Turnstile verification failed", e);
    return false;
  }
}
