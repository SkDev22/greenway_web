-- IELTS: website enquiries record interest only; staff register students (uses a seat).
-- Rename in place so any existing rows keep their meaning.
ALTER TYPE "public"."ielts_registration_status" RENAME VALUE 'requested' TO 'interested';--> statement-breakpoint
ALTER TYPE "public"."ielts_registration_status" RENAME VALUE 'confirmed' TO 'registered';
