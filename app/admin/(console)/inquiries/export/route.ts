import { exportInquiries, parseFilters } from "@/lib/admin/inquiries";
import { answerEntries } from "@/lib/eligibility";
import { logActivity } from "@/lib/audit";
import { getStaff, pendingSetup } from "@/lib/auth-guard";
import { can } from "@/lib/roles";

/** CSV of the enquiries matching the current filters. Admins and super admins only. */

// Answer columns follow the questions actually asked (they can change in Admin → Eligibility check)

/** Quote a CSV cell, and stop spreadsheet formula injection (cells starting with = + - @). */
function cell(value: unknown) {
  let s = value == null ? "" : value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const colombo = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Colombo", dateStyle: "short", timeStyle: "short" }).format(d) : "";

export async function GET(request: Request) {
  const staff = await getStaff();
  if (!staff) return new Response("Please sign in.", { status: 401 });
  const setup = pendingSetup(staff);
  if (setup.password || setup.twoFactor || !can(staff.role, "inquiries.export")) {
    return new Response("You don't have permission to export enquiries.", { status: 403 });
  }

  const filters = parseFilters(Object.fromEntries(new URL(request.url).searchParams));
  const rows = await exportInquiries(filters, staff.id);

  const answerMaps = rows.map(({ inquiry }) => new Map(answerEntries(inquiry.answers)));
  const answerKeys = [...new Set(answerMaps.flatMap((m) => [...m.keys()]))];
  const header = ["Ref", "Received (Sri Lanka)", "Source", "Status", "Closed reason", "Name", "Phone", "Email", "Service", "Prefers", "Message", "Assigned to", "First reply", "Eligibility result", ...answerKeys];
  const lines = rows.map(({ inquiry: r, assignedName }, i) =>
    [
      r.ref,
      colombo(r.createdAt),
      r.source,
      r.status,
      r.closedReason,
      r.name,
      r.phone,
      r.email,
      r.service,
      r.method === "Call" ? "Phone call" : r.method,
      r.message,
      assignedName,
      colombo(r.firstContactedAt),
      r.eligibilityResult,
      ...answerKeys.map((k) => answerMaps[i]!.get(k)),
    ]
      .map(cell)
      .join(","),
  );
  // BOM so Excel opens it as UTF-8 (Sinhala and Tamil names display correctly)
  const csv = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");

  await logActivity({
    actorId: staff.id,
    action: "inquiry.export",
    summary: `Exported ${rows.length} enquiries to CSV`,
    details: { filters: { ...filters, ref: undefined } },
  });

  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Colombo" }).format(new Date());
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="greenway-enquiries-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
