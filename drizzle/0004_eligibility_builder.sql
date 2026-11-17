CREATE TYPE "public"."eligibility_form_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TABLE "eligibility_forms" (
	"id" serial PRIMARY KEY NOT NULL,
	"status" "eligibility_form_status" DEFAULT 'draft' NOT NULL,
	"config" jsonb NOT NULL,
	"note" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"published_by" text
);
--> statement-breakpoint
ALTER TABLE "inquiries" ADD COLUMN "eligibility_result" text;--> statement-breakpoint
ALTER TABLE "inquiries" ADD COLUMN "eligibility_version" integer;--> statement-breakpoint
ALTER TABLE "eligibility_forms" ADD CONSTRAINT "eligibility_forms_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "eligibility_forms" ADD CONSTRAINT "eligibility_forms_published_by_user_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "eligibility_forms_one_draft" ON "eligibility_forms" USING btree ("status") WHERE "eligibility_forms"."status" = 'draft';--> statement-breakpoint
CREATE UNIQUE INDEX "eligibility_forms_one_published" ON "eligibility_forms" USING btree ("status") WHERE "eligibility_forms"."status" = 'published';