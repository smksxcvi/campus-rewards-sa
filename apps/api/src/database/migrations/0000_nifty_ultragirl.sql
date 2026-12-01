CREATE TABLE "organisation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legal_name" text NOT NULL,
	"display_name" text NOT NULL,
	"org_type" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"contract_tier" text,
	"permitted_scopes" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "programme" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" text NOT NULL,
	"contract_ref" text,
	"valid_from" date,
	"valid_to" date,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"site_code" text NOT NULL,
	"name" text NOT NULL,
	"site_type" text,
	"location_coarse" text,
	"active_from" date,
	"active_to" date,
	"responsible_operator_id" uuid,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "org_scope_grant" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"scope_type" text NOT NULL,
	"scope_ref_id" uuid,
	"permissions" text[] DEFAULT '{}' NOT NULL,
	"valid_from" timestamp with time zone DEFAULT now() NOT NULL,
	"valid_to" timestamp with time zone,
	"granted_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participant_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"pseudonymous_ref" text NOT NULL,
	"institution_membership_ref" text,
	"reward_eligible" boolean DEFAULT true NOT NULL,
	"contact_preference" text,
	"privacy_preferences" jsonb DEFAULT '{}'::jsonb,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid,
	"role" text NOT NULL,
	"site_assignments" uuid[] DEFAULT '{}' NOT NULL,
	"account_status" text DEFAULT 'invited' NOT NULL,
	"auth_provider" text DEFAULT 'embedded' NOT NULL,
	"auth_subject" text,
	"mfa_enabled" boolean DEFAULT false NOT NULL,
	"contact_email" text,
	"password_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "material_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"material_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"display_label" text NOT NULL,
	"family" text NOT NULL,
	"accepted_forms" text[] DEFAULT '{}' NOT NULL,
	"rejected_forms" text[] DEFAULT '{}' NOT NULL,
	"standard_unit" text DEFAULT 'kg' NOT NULL,
	"contamination_rule" text,
	"reporting_category" text,
	"effective_from" date NOT NULL,
	"effective_to" date,
	"approval_status" text DEFAULT 'draft' NOT NULL,
	"approved_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "material" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid,
	"material_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collection_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"site_id" uuid NOT NULL,
	"programme_id" uuid,
	"material_version_id" uuid NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"received_by_system_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source_channel" text DEFAULT 'manual' NOT NULL,
	"submitter_id" uuid,
	"verifier_id" uuid,
	"measurement_method" text DEFAULT 'manual' NOT NULL,
	"device_id" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"reason_codes" text[] DEFAULT '{}' NOT NULL,
	"evidence_primary_id" uuid,
	"idempotency_key" text,
	"source_system_ref" text,
	"record_version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"reversal_of_id" uuid,
	"reversal_reason" text
);
--> statement-breakpoint
CREATE TABLE "event_correction" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"corrected_field" text NOT NULL,
	"old_value" text,
	"new_value" text,
	"actor_id" uuid NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reason" text NOT NULL,
	"approved_by" uuid
);
--> statement-breakpoint
CREATE TABLE "event_quantity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"gross_weight" numeric(18, 6),
	"tare_weight" numeric(18, 6),
	"net_weight" numeric(18, 6),
	"weight_unit" text DEFAULT 'kg' NOT NULL,
	"submitted_quantity" numeric(18, 6) NOT NULL,
	"accepted_quantity" numeric(18, 6),
	"rejected_quantity" numeric(18, 6) DEFAULT '0' NOT NULL,
	"quantity_unit" text DEFAULT 'kg' NOT NULL,
	"measurement_confidence" text DEFAULT 'manual' NOT NULL,
	"quality_category" text,
	"contamination_pct" numeric(6, 3),
	CONSTRAINT "event_quantity_event_id_unique" UNIQUE("event_id")
);
--> statement-breakpoint
CREATE TABLE "event_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"from_status" text,
	"to_status" text NOT NULL,
	"actor_id" uuid,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reason_code" text,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "evidence_attachment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"event_id" uuid,
	"transfer_id" uuid,
	"attachment_type" text NOT NULL,
	"object_key" text NOT NULL,
	"checksum_sha256" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"content_type" text NOT NULL,
	"uploaded_by" uuid NOT NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"access_classification" text DEFAULT 'internal' NOT NULL,
	"retention_date" date,
	"malware_scan_status" text DEFAULT 'pending' NOT NULL,
	"scanned_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "audit_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid,
	"actor_id" uuid,
	"actor_type" text DEFAULT 'user' NOT NULL,
	"action" text NOT NULL,
	"object_type" text NOT NULL,
	"object_id" uuid,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"success" boolean DEFAULT true NOT NULL,
	"failure_reason" text,
	"reason" text,
	"correlation_id" text,
	"before_after" jsonb,
	"source_ip" text
);
--> statement-breakpoint
ALTER TABLE "programme" ADD CONSTRAINT "programme_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site" ADD CONSTRAINT "site_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "org_scope_grant" ADD CONSTRAINT "org_scope_grant_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "org_scope_grant" ADD CONSTRAINT "org_scope_grant_user_id_user_account_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "org_scope_grant" ADD CONSTRAINT "org_scope_grant_granted_by_user_account_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."user_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participant_profile" ADD CONSTRAINT "participant_profile_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_account" ADD CONSTRAINT "user_account_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material_version" ADD CONSTRAINT "material_version_material_id_material_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."material"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material" ADD CONSTRAINT "material_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_event" ADD CONSTRAINT "collection_event_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_event" ADD CONSTRAINT "collection_event_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_event" ADD CONSTRAINT "collection_event_programme_id_programme_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."programme"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_event" ADD CONSTRAINT "collection_event_material_version_id_material_version_id_fk" FOREIGN KEY ("material_version_id") REFERENCES "public"."material_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_event" ADD CONSTRAINT "collection_event_submitter_id_user_account_id_fk" FOREIGN KEY ("submitter_id") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_event" ADD CONSTRAINT "collection_event_verifier_id_user_account_id_fk" FOREIGN KEY ("verifier_id") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_event" ADD CONSTRAINT "collection_event_updated_by_user_account_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_correction" ADD CONSTRAINT "event_correction_event_id_collection_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."collection_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_correction" ADD CONSTRAINT "event_correction_actor_id_user_account_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user_account"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_correction" ADD CONSTRAINT "event_correction_approved_by_user_account_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_quantity" ADD CONSTRAINT "event_quantity_event_id_collection_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."collection_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_status_history" ADD CONSTRAINT "event_status_history_event_id_collection_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."collection_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_status_history" ADD CONSTRAINT "event_status_history_actor_id_user_account_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_attachment" ADD CONSTRAINT "evidence_attachment_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_attachment" ADD CONSTRAINT "evidence_attachment_event_id_collection_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."collection_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_attachment" ADD CONSTRAINT "evidence_attachment_uploaded_by_user_account_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user_account"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_actor_id_user_account_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "organisation_legal_name_idx" ON "organisation" USING btree ("legal_name");--> statement-breakpoint
CREATE INDEX "programme_org_idx" ON "programme" USING btree ("org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "site_org_code_uq" ON "site" USING btree ("org_id","site_code");--> statement-breakpoint
CREATE INDEX "site_org_idx" ON "site" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "org_scope_grant_user_idx" ON "org_scope_grant" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "participant_profile_org_idx" ON "participant_profile" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "user_account_org_idx" ON "user_account" USING btree ("org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_account_contact_email_uq" ON "user_account" USING btree ("contact_email");--> statement-breakpoint
CREATE UNIQUE INDEX "material_version_uq" ON "material_version" USING btree ("material_id","version");--> statement-breakpoint
CREATE INDEX "material_version_material_idx" ON "material_version" USING btree ("material_id");--> statement-breakpoint
CREATE UNIQUE INDEX "material_code_uq" ON "material" USING btree ("material_code");--> statement-breakpoint
CREATE INDEX "collection_event_org_occurred_idx" ON "collection_event" USING btree ("org_id","occurred_at");--> statement-breakpoint
CREATE INDEX "collection_event_org_status_idx" ON "collection_event" USING btree ("org_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "collection_event_idempotency_uq" ON "collection_event" USING btree ("idempotency_key") WHERE idempotency_key IS NOT NULL;--> statement-breakpoint
CREATE INDEX "event_correction_event_idx" ON "event_correction" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_quantity_event_idx" ON "event_quantity" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_status_history_event_idx" ON "event_status_history" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "evidence_attachment_org_idx" ON "evidence_attachment" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "audit_event_org_occurred_idx" ON "audit_event" USING btree ("org_id","occurred_at");--> statement-breakpoint
CREATE INDEX "audit_event_object_idx" ON "audit_event" USING btree ("object_type","object_id");