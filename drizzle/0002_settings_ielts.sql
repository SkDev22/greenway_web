CREATE TYPE "public"."ielts_mode" AS ENUM('In office', 'Online', 'In office & online');--> statement-breakpoint
CREATE TYPE "public"."ielts_registration_status" AS ENUM('requested', 'confirmed', 'cancelled');--> statement-breakpoint
CREATE TABLE "closures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"message" text NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ielts_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"schedule" text NOT NULL,
	"mode" "ielts_mode" DEFAULT 'In office' NOT NULL,
	"seats" integer NOT NULL,
	"fee_lkr" integer,
	"show_fee" boolean DEFAULT false NOT NULL,
	"registration_open" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inquiries" ADD COLUMN "ielts_batch_id" uuid;--> statement-breakpoint
ALTER TABLE "inquiries" ADD COLUMN "ielts_registration" "ielts_registration_status";--> statement-breakpoint
ALTER TABLE "closures" ADD CONSTRAINT "closures_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "closures_ends_on_idx" ON "closures" USING btree ("ends_on");--> statement-breakpoint
CREATE INDEX "ielts_batches_starts_on_idx" ON "ielts_batches" USING btree ("starts_on");--> statement-breakpoint
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_ielts_batch_id_ielts_batches_id_fk" FOREIGN KEY ("ielts_batch_id") REFERENCES "public"."ielts_batches"("id") ON DELETE set null ON UPDATE no action;