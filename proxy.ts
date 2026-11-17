import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/*
 * Quick redirect to the login page for visitors with no session cookie.
 * This is a convenience, NOT security: it only checks that a cookie exists.
 * The real checks are requireStaff/requirePermission (pages) and assertPermission (actions).
 * When languages are added (docs/LANGUAGE-IMPLEMENTATION.md), merge the next-intl proxy into this file.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return NextResponse.next();
  if (!getSessionCookie(request)) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
