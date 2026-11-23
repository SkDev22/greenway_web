/*
 * Demo mode: a private copy of the site for the owner to try before launch (docs/DEMO-DEPLOYMENT.md).
 *
 * Turned on only by DEMO_MODE=1 in the demo Vercel project. The real site never sets it, so for the
 * real deployment everything in this file is inert. When on:
 *   - every page asks for a password (DEMO_PASSWORD) before anything loads (proxy.ts)
 *   - search engines are told not to index anything (X-Robots-Tag header, robots.txt, meta tag)
 *   - a "Demo site" bar shows at the top of every public page
 *   - canonical URLs, the sitemap and structured data use the demo address (APP_URL), not the real domain
 *
 * Server-side only: DEMO_MODE isn't a NEXT_PUBLIC_ variable, so in the browser it is always off.
 */

export const isDemo = () => process.env.DEMO_MODE === "1";

/** Paths that must work without the demo password */
export function isDemoPublicPath(pathname: string) {
  // Vercel's daily job calls this itself (protected by CRON_SECRET); uptime monitors call /api/health.
  // /media/<id> (uploaded photos) is fetched by Vercel's image optimiser, which doesn't have the password;
  // those photos are public on the real site anyway.
  return pathname === "/api/cron/daily" || pathname === "/api/health" || pathname.startsWith("/media/");
}

/** Same time whatever the input, so the password can't be guessed one character at a time */
function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/**
 * Checks an HTTP Basic "Authorization" header against the demo password.
 * Any username is accepted; only the password matters.
 */
export function demoPasswordOk(authorization: string | null, password: string) {
  if (!authorization?.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = atob(authorization.slice(6).trim());
  } catch {
    return false;
  }
  const colon = decoded.indexOf(":");
  if (colon < 0) return false;
  return safeEqual(decoded.slice(colon + 1), password);
}
