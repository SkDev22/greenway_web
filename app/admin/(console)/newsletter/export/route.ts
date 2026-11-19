import { asc, eq } from "drizzle-orm";
import { logActivity } from "@/lib/audit";
import { getStaff, pendingSetup } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";
import { unsubscribeUrl } from "@/lib/newsletter";
import { can } from "@/lib/roles";

/** CSV of subscribers (default: confirmed subscribers only). Admins and super admins only. */

function cell(value: unknown) {
  let s = value == null ? "" : value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const staff = await getStaff();
  if (!staff) return new Response("Please sign in.", { status: 401 });
  const setup = pendingSetup(staff);
  if (setup.password || setup.twoFactor || !can(staff.role, "newsletter.export")) {
    return new Response("You don't have permission to export subscribers.", { status: 403 });
  }

  const requested = new URL(request.url).searchParams.get("status");
  const status = requested === "pending" || requested === "unsubscribed" ? requested : "active";
  const rows = await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.status, status)).orderBy(asc(newsletterSubscribers.createdAt));

  const header = ["Email", "Status", "Signed up", "Confirmed", "Unsubscribe link"];
  const lines = rows.map((r) => [r.email, r.status, r.createdAt, r.confirmedAt, unsubscribeUrl(r.token)].map(cell).join(","));
  const csv = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");

  await logActivity({ actorId: staff.id, action: "newsletter.export", summary: `Exported ${rows.length} ${status} newsletter subscribers`, entityType: "newsletter_subscriber" });

  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Colombo" }).format(new Date());
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="greenway-subscribers-${status}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
