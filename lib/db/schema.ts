import { sql } from "drizzle-orm";
import { boolean, date, index, integer, jsonb, pgEnum, pgSequence, pgTable, primaryKey, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { FormConfig } from "../eligibility-form";
import type { StoredAnswers } from "../eligibility";
import { user } from "./auth-schema";

/*
 * Database schema. After changing this file:
 *   npm run db:generate   → writes a SQL migration into drizzle/ (review it, commit it)
 *   npm run db:migrate    → applies it to the database in DATABASE_URL
 * Plan: docs/BACKEND-PLAN.md §6
 */

export const inquirySource = pgEnum("inquiry_source", ["Contact", "Eligibility", "Booking", "IELTS"]);
export const inquiryStatus = pgEnum("inquiry_status", ["New", "Contacted", "In progress", "Closed"]);
export const contactMethod = pgEnum("contact_method", ["WhatsApp", "Call", "Email"]);
export const ieltsRegistrationStatus = pgEnum("ielts_registration_status", ["requested", "confirmed", "cancelled"]);
export const inquiryEventType = pgEnum("inquiry_event_type", ["created", "status", "note", "assigned", "ielts"]);

/** Readable, sequential references: GVC-1001, GVC-1002, … */
export const inquiryRefSeq = pgSequence("inquiry_ref_seq", { startWith: 1001 });

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ref: text("ref").notNull().unique().default(sql`'GVC-' || nextval('inquiry_ref_seq')`),
    source: inquirySource("source").notNull(),
    status: inquiryStatus("status").notNull().default("New"),

    name: text("name").notNull(),
    /** As typed by the visitor, e.g. "077 123 4567" */
    phone: text("phone").notNull(),
    /** Normalised for WhatsApp links and duplicate checks, e.g. "+94771234567" */
    phoneE164: text("phone_e164").notNull(),
    email: text("email"),
    service: text("service").notNull(),
    method: contactMethod("method").notNull(),
    message: text("message"),
    /** Eligibility-check answers, keyed by question (goal, dest, age, …) */
    answers: jsonb("answers").$type<StoredAnswers>(),
    /** Language the visitor used (ready for Sinhala/Tamil, see docs/LANGUAGE-IMPLEMENTATION.md) */
    locale: text("locale").notNull().default("en"),
    consentAt: timestamp("consent_at", { withTimezone: true }),

    // Filled in by the admin console (Phase 3)
    assignedTo: text("assigned_to").references(() => user.id, { onDelete: "set null" }),
    closedReason: text("closed_reason"),
    firstContactedAt: timestamp("first_contacted_at", { withTimezone: true }),
    /** IELTS registrations: the batch chosen on the contact form, and whether staff confirmed a seat */
    ieltsBatchId: uuid("ielts_batch_id").references(() => ieltsBatches.id, { onDelete: "set null" }),
    ieltsRegistration: ieltsRegistrationStatus("ielts_registration"),
    /** Eligibility check: the result shown to the visitor (internal name) and the form version used */
    eligibilityResult: text("eligibility_result"),
    eligibilityVersion: integer("eligibility_version"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("inquiries_created_idx").on(t.createdAt),
    index("inquiries_status_created_idx").on(t.status, t.createdAt),
    index("inquiries_phone_created_idx").on(t.phoneE164, t.createdAt),
  ],
);

/** Timeline for each enquiry: creation, status changes, notes, assignments. */
export const inquiryEvents = pgTable(
  "inquiry_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    inquiryId: uuid("inquiry_id")
      .notNull()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    type: inquiryEventType("type").notNull(),
    body: text("body"),
    fromStatus: inquiryStatus("from_status"),
    toStatus: inquiryStatus("to_status"),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("inquiry_events_inquiry_idx").on(t.inquiryId, t.createdAt)],
);

/**
 * Form rate limiting: one row per (form + hashed IP, time window).
 * Only a one-way hash of the IP is stored; rows are cleared after a day (Phase 7 daily job).
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);

/**
 * Activity log: who changed what, and when (Admin → Activity log).
 * `security` rows (sign-ins, failed sign-ins, password and 2FA changes) are visible to super admins only.
 */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }), // null = system or anonymous
    action: text("action").notNull(), // e.g. "staff.create", "auth.sign_in"
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    summary: text("summary").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>(),
    security: boolean("security").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_created_idx").on(t.createdAt), index("audit_log_security_created_idx").on(t.security, t.createdAt)],
);

/* ---------- Phase 4: site settings, closures, IELTS ---------- */

/**
 * Editable site settings, one row per group ("contact", "hours", "figures", "eligibility", "notifications").
 * Values are validated with the Zod schemas in lib/settings/schema.ts before saving and when read;
 * a missing or invalid group falls back to the defaults in code.
 */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

/** Office closures (Poya days, holidays). Shown on the contact page and footer, and sent to Google. */
export const closures = pgTable(
  "closures",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    startsOn: date("starts_on").notNull(), // "YYYY-MM-DD", Sri Lanka dates
    endsOn: date("ends_on").notNull(),
    message: text("message").notNull(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("closures_ends_on_idx").on(t.endsOn)],
);

export const ieltsMode = pgEnum("ielts_mode", ["In office", "Online", "In office & online"]);

/** IELTS preparation batches. The website always shows the next open batch with seats left. */
export const ieltsBatches = pgTable(
  "ielts_batches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(), // "January weekday batch"
    startsOn: date("starts_on").notNull(),
    endsOn: date("ends_on"),
    schedule: text("schedule").notNull(), // "Mon–Wed, 6–8 PM"
    mode: ieltsMode("mode").notNull().default("In office"),
    seats: integer("seats").notNull(),
    feeLkr: integer("fee_lkr"),
    showFee: boolean("show_fee").notNull().default(false),
    registrationOpen: boolean("registration_open").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [index("ielts_batches_starts_on_idx").on(t.startsOn)],
);

export type InquiryRow = typeof inquiries.$inferSelect;
export type NewInquiryRow = typeof inquiries.$inferInsert;

/* ---------- Eligibility check builder ---------- */

export const eligibilityFormStatus = pgEnum("eligibility_form_status", ["draft", "published", "archived"]);

/**
 * Versions of the eligibility check (Admin → Eligibility check). At most one draft and one
 * published version exist at a time; publishing archives the previous one. The id is the
 * version number shown to staff and stored on each enquiry.
 */
export const eligibilityForms = pgTable(
  "eligibility_forms",
  {
    id: serial("id").primaryKey(),
    status: eligibilityFormStatus("status").notNull().default("draft"),
    config: jsonb("config").$type<FormConfig>().notNull(),
    note: text("note"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    publishedBy: text("published_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    uniqueIndex("eligibility_forms_one_draft").on(t.status).where(sql`${t.status} = 'draft'`),
    uniqueIndex("eligibility_forms_one_published").on(t.status).where(sql`${t.status} = 'published'`),
  ],
);
