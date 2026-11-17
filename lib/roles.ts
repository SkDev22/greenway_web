/**
 * Staff roles and permissions (docs/BACKEND-PLAN.md §4.3).
 * Shared by server and client: the server enforces, the client only hides what you can't use.
 */

export const ROLES = ["super_admin", "admin", "consultant", "content_editor"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  consultant: "Consultant",
  content_editor: "Content editor",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: "Everything, including technical settings and admin accounts",
  admin: "Runs the business side: enquiries, content, settings and staff",
  consultant: "Works enquiries and IELTS registrations",
  content_editor: "Website content and settings only; no access to enquiries",
};

const ALL: Role[] = [...ROLES];
const MANAGERS: Role[] = ["super_admin", "admin"];

const PERMISSIONS = {
  "dashboard.view": ALL,
  "inquiries.view": ["super_admin", "admin", "consultant"],
  "inquiries.export": MANAGERS,
  "inquiries.delete": MANAGERS,
  "ielts.manage": ["super_admin", "admin", "content_editor"],
  "ielts.registrations": ["super_admin", "admin", "consultant"],
  "content.manage": ["super_admin", "admin", "content_editor"],
  "settings.manage": ["super_admin", "admin", "content_editor"],
  /** Edit the eligibility check draft (questions, results) */
  "eligibility.edit": ["super_admin", "admin", "content_editor"],
  /** Publish it to the website: results are what people act on, so managers only */
  "eligibility.publish": MANAGERS,
  "settings.notifications": MANAGERS,
  "newsletter.view": ["super_admin", "admin", "content_editor"],
  "newsletter.export": MANAGERS,
  "staff.manage": MANAGERS,
  "activity.view": MANAGERS,
  /** Sign-ins, failed sign-ins and other security events in the activity log */
  "activity.security": ["super_admin"],
  "system.manage": ["super_admin"],
} satisfies Record<string, Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function can(role: string | null | undefined, permission: Permission): boolean {
  return isRole(role) && (PERMISSIONS[permission] as Role[]).includes(role);
}

/** Which roles `actor` may create, edit, disable or remove. Admins can't touch admins or super admins. */
export function manageableRoles(actor: string | null | undefined): Role[] {
  if (actor === "super_admin") return [...ROLES];
  if (actor === "admin") return ["consultant", "content_editor"];
  return [];
}

export function canManage(actor: string | null | undefined, target: string | null | undefined): boolean {
  return isRole(target) && manageableRoles(actor).includes(target);
}

/** Two-factor authentication is required for these roles before they can use the console. */
export function requiresTwoFactor(role: string | null | undefined): boolean {
  return role === "super_admin" || role === "admin";
}
