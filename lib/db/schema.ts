import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgEnum, pgSequence, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

/*
 * Database schema. After changing this file:
 *   npm run db:generate   → writes a SQL migration into drizzle/ (review it, commit it)
 *   npm run db:migrate    → applies it to the database in DATABASE_URL
 * Plan: docs/BACKEND-PLAN.md §6
 */

export const inquirySource = pgEnum("inquiry_source", ["Contact", "Eligibility", "Booking", "IELTS"]);
export const inquiryStatus = pgEnum("inquiry_status", ["New", "Contacted", "In progress", "Closed"]);
export const contactMethod = pgEnum("contact_method", ["WhatsApp", "Call", "Email"]);
export const inquiryEventType = pgEnum("inquiry_event_type", ["created", "status", "note", "assigned"]);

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
    answers: jsonb("answers").$type<Record<string, string>>(),
    /** Language the visitor used (ready for Sinhala/Tamil, see docs/LANGUAGE-IMPLEMENTATION.md) */
    locale: text("locale").notNull().default("en"),
    consentAt: timestamp("consent_at", { withTimezone: true }),

    // Filled in by the admin console (Phase 3). Foreign key to staff users is added in Phase 2.
    assignedTo: text("assigned_to"),
    closedReason: text("closed_reason"),
    firstContactedAt: timestamp("first_contacted_at", { withTimezone: true }),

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
    // Foreign key to staff users is added in Phase 2
    actorId: text("actor_id"),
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

export type InquiryRow = typeof inquiries.$inferSelect;
export type NewInquiryRow = typeof inquiries.$inferInsert;
