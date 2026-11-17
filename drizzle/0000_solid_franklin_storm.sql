CREATE TYPE "public"."contact_method" AS ENUM('WhatsApp', 'Call', 'Email');--> statement-breakpoint
CREATE TYPE "public"."inquiry_event_type" AS ENUM('created', 'status', 'note', 'assigned');--> statement-breakpoint
CREATE TYPE "public"."inquiry_source" AS ENUM('Contact', 'Eligibility', 'Booking', 'IELTS');--> statement-breakpoint
CREATE TYPE "public"."inquiry_status" AS ENUM('New', 'Contacted', 'In progress', 'Closed');--> statement-breakpoint
CREATE SEQUENCE "public"."inquiry_ref_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1;--> statement-breakpoint
CREATE TABLE "inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ref" text DEFAULT 'GVC-' || nextval('inquiry_ref_seq') NOT NULL,
	"source" "inquiry_source" NOT NULL,
	"status" "inquiry_status" DEFAULT 'New' NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"phone_e164" text NOT NULL,
	"email" text,
	"service" text NOT NULL,
	"method" "contact_method" NOT NULL,
	"message" text,
	"answers" jsonb,
	"locale" text DEFAULT 'en' NOT NULL,
	"consent_at" timestamp with time zone,
	"assigned_to" text,
	"closed_reason" text,
	"first_contacted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inquiries_ref_unique" UNIQUE("ref")
);
--> statement-breakpoint
CREATE TABLE "inquiry_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inquiry_id" uuid NOT NULL,
	"type" "inquiry_event_type" NOT NULL,
	"body" text,
	"from_status" "inquiry_status",
	"to_status" "inquiry_status",
	"actor_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "rate_limits_key_window_start_pk" PRIMARY KEY("key","window_start")
);
--> statement-breakpoint
ALTER TABLE "inquiry_events" ADD CONSTRAINT "inquiry_events_inquiry_id_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inquiries_created_idx" ON "inquiries" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "inquiries_status_created_idx" ON "inquiries" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "inquiries_phone_created_idx" ON "inquiries" USING btree ("phone_e164","created_at");--> statement-breakpoint
CREATE INDEX "inquiry_events_inquiry_idx" ON "inquiry_events" USING btree ("inquiry_id","created_at");