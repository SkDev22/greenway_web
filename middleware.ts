import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { demoPasswordOk, isDemo, isDemoPublicPath } from "@/lib/demo";

/*
 * Runs before every page and API request (not static files).
 *
 * 1. Demo mode only (DEMO_MODE=1, docs/DEMO-DEPLOYMENT.md): ask for the demo password and tell search
 *    engines not to index anything. On the real site this step does nothing.
 * 2. /admin: quick redirect to the login page for visitors with no session cookie.
 *    This is a convenience, NOT security: it only checks that a cookie exists.
 *    The real checks are requireStaff/requirePermission (pages) and assertPermission (actions).
 *
 * Why middleware.ts and not proxy.ts: Next.js 16 renamed this file to proxy.ts, but proxy.ts always runs on the
 * Node.js runtime, and Netlify can't yet package Node.js middleware (opennextjs-netlify issue #3575: the build
 * fails with "Cannot find module ./chunks/[turbopack]_runtime.js"). middleware.ts still works in Next.js 16 and
 * runs on the Edge runtime, which Netlify builds natively. The code here only reads cookies, headers and env
 * vars, so it is Edge-safe; keep it that way (no Node-only imports). Next.js prints a deprecation notice when
 * building; move back to proxy.ts once Netlify supports it.
 *
 * When languages are added (docs/LANGUAGE-IMPLEMENTATION.md), merge the next-intl middleware into this file.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isDemo() && !isDemoPublicPath(pathname)) {
    const password = process.env.DEMO_PASSWORD;
    // Fail closed: a demo with no password set must not be open to the public
    if (!password) return new NextResponse("Demo mode is on but DEMO_PASSWORD is not set.", { status: 503 });
    if (!demoPasswordOk(request.headers.get("authorization"), password)) {
      return new NextResponse("This demo site is private. Ask Greenway for the password.", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="Greenway demo", charset="UTF-8"', "X-Robots-Tag": "noindex, nofollow" },
      });
    }
  }

  const res = adminGate(request, pathname, search);
  if (isDemo()) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

function adminGate(request: NextRequest, pathname: string, search: string) {
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  if (!isAdmin || pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return NextResponse.next();
  if (!getSessionCookie(request)) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

// Everything except Next's static files (scripts, styles, optimised images) and the favicon
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
