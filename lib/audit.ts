import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema";

export type ActivityInput = {
  /** Staff user who did it; null for anonymous or system events (e.g. a failed sign-in) */
  actorId: string | null;
  /** Dotted action name, e.g. "staff.create", "auth.sign_in" */
  action: string;
  /** Plain-English line shown in the activity log, e.g. "Added Nimali Perera as Consultant" */
  summary: string;
  entityType?: string;
  entityId?: string;
  /** Extra context, e.g. before/after values. Never include passwords or secrets. */
  details?: Record<string, unknown>;
  /** Sign-ins, password and 2FA changes: visible to super admins only */
  security?: boolean;
};

/** Record an activity. Never throws: logging must not break the action being logged. */
export async function logActivity(input: ActivityInput): Promise<void> {
  try {
    await db.insert(auditLog).values({
      actorId: input.actorId,
      action: input.action,
      summary: input.summary,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      details: input.details ?? null,
      security: input.security ?? false,
    });
  } catch (e) {
    console.error("[audit] could not record activity", input.action, e);
  }
}
