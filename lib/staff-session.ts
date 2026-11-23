/*
 * How long a staff sign-in lasts (lib/auth.ts). Staff sign in every morning and are signed out
 * automatically at the end of the day:
 *   - a session ends at the next midnight, Sri Lanka time, or MAX_SESSION_HOURS after sign-in,
 *     whichever comes first
 *   - someone signing in late in the evening still gets at least MIN_SESSION_MINUTES
 *   - using the console does NOT extend the session (session refresh is turned off)
 * Not "server-only": lib/auth imports it and the scripts/ folder imports lib/auth.
 */

/** Longest possible session (also the cookie lifetime), e.g. 7 AM sign-in → 11 PM at the latest */
export const MAX_SESSION_HOURS = 16;
/** Sign in at 23:50 → still signed in until 00:50, not logged out ten minutes later */
export const MIN_SESSION_MINUTES = 60;

/** Sri Lanka has no daylight saving: always UTC+5:30 */
const COLOMBO_OFFSET = "+05:30";

/** The next midnight in Sri Lanka after `now`. */
export function nextColomboMidnight(now: Date): Date {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(now); // "YYYY-MM-DD"
  const midnightToday = new Date(`${today}T00:00:00${COLOMBO_OFFSET}`);
  return new Date(midnightToday.getTime() + 24 * 60 * 60 * 1000);
}

/** When a staff session that starts at `now` must end. */
export function staffSessionExpiry(now: Date = new Date()): Date {
  const latest = now.getTime() + MAX_SESSION_HOURS * 60 * 60 * 1000;
  const earliest = now.getTime() + MIN_SESSION_MINUTES * 60 * 1000;
  const midnight = nextColomboMidnight(now).getTime();
  return new Date(Math.max(earliest, Math.min(latest, midnight)));
}
