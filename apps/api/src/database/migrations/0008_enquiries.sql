CREATE TABLE IF NOT EXISTS "enquiry" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "email" text NOT NULL,
  "organisation" text,
  "enquiry_type" text NOT NULL,
  "message" text NOT NULL,
  "status" text DEFAULT 'new' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "enquiry_enquiry_type_check" CHECK ("enquiry_type" IN ('university', 'brand', 'recovery_partner', 'student', 'general')),
  CONSTRAINT "enquiry_status_check" CHECK ("status" IN ('new', 'in_progress', 'closed'))
);

CREATE INDEX IF NOT EXISTS "enquiry_created_idx" ON "enquiry" ("created_at");
CREATE INDEX IF NOT EXISTS "enquiry_status_idx" ON "enquiry" ("status");
