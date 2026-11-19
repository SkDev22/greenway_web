import { unsubscribe } from "@/lib/newsletter";

/**
 * One-click unsubscribe (RFC 8058). Newsletter emails carry the headers
 *   List-Unsubscribe: <https://…/api/newsletter/unsubscribe?token=…>
 *   List-Unsubscribe-Post: List-Unsubscribe=One-Click
 * so Gmail, Yahoo and others can show an "Unsubscribe" button that POSTs here directly.
 * People clicking the link in the email body go to the /newsletter/unsubscribe page instead.
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const result = await unsubscribe(token).catch(() => "invalid" as const);
  return new Response(result === "unsubscribed" ? "Unsubscribed" : "Invalid link", { status: result === "unsubscribed" ? 200 : 404 });
}
