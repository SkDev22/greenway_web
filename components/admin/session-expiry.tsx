"use client";

import { useEffect, useState } from "react";

/**
 * Signs staff out of an open console tab at the end of the day. The server already refuses the
 * session after it expires (lib/staff-session.ts); this just takes the screen back to the login
 * page on time instead of waiting for the next click, and warns 10 minutes before.
 */
const WARN_MS = 10 * 60 * 1000;
/** setTimeout can't wait longer than ~24.8 days; sessions are far shorter, but stay safe */
const MAX_TIMEOUT = 2_000_000_000;

export function SessionExpiry({ expiresAt }: { expiresAt: string }) {
  const [warn, setWarn] = useState(false);

  useEffect(() => {
    const end = Date.parse(expiresAt);
    const leave = () => window.location.assign("/admin/login?ended=1");
    const check = () => {
      const left = end - Date.now();
      if (left <= 0) return leave();
      setWarn(left <= WARN_MS);
    };
    check();
    const timers = [
      setTimeout(leave, Math.min(Math.max(0, end - Date.now()), MAX_TIMEOUT)),
      setTimeout(() => setWarn(true), Math.min(Math.max(0, end - WARN_MS - Date.now()), MAX_TIMEOUT)),
    ];
    // Laptops sleep: timers pause, so check again whenever the tab comes back into view
    document.addEventListener("visibilitychange", check);
    return () => {
      timers.forEach(clearTimeout);
      document.removeEventListener("visibilitychange", check);
    };
  }, [expiresAt]);

  if (!warn) return null;
  const time = new Intl.DateTimeFormat("en-LK", { timeZone: "Asia/Colombo", timeStyle: "short" }).format(new Date(expiresAt));
  return (
    <div role="status" className="rounded-[14px] border border-[#EAD9A8] bg-cream px-4 py-3 text-sm text-gold-text">
      You&apos;ll be signed out at {time} (end of the day). Save what you&apos;re working on.
    </div>
  );
}
