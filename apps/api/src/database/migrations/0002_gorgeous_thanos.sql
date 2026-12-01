CREATE TABLE "receipt_confirmation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transfer_id" uuid NOT NULL,
	"receiver_org_id" uuid NOT NULL,
	"received_weight" numeric(18, 6) NOT NULL,
	"weight_unit" text DEFAULT 'kg' NOT NULL,
	"accepted_amount" numeric(18, 6) NOT NULL,
	"rejected_amount" numeric(18, 6) DEFAULT '0' NOT NULL,
	"quality_category" text,
	"contamination_category" text,
	"receiving_party_id" uuid,
	"confirmed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"proof_reference" text,
	"discrepancy_reason" text,
	CONSTRAINT "receipt_confirmation_transfer_id_unique" UNIQUE("transfer_id")
);
--> statement-breakpoint
CREATE TABLE "reconciliation_exception" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transfer_id" uuid NOT NULL,
	"org_id" uuid NOT NULL,
	"declared_qty" numeric(18, 6) NOT NULL,
	"received_qty" numeric(18, 6) NOT NULL,
	"variance" numeric(18, 6) NOT NULL,
	"unit" text DEFAULT 'kg' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"resolution_note" text,
	"assigned_to" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "transfer_line" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transfer_id" uuid NOT NULL,
	"collection_event_id" uuid,
	"material_version_id" uuid NOT NULL,
	"declared_quantity" numeric(18, 6) NOT NULL,
	"unit" text DEFAULT 'kg' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transfer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"source_site_id" uuid NOT NULL,
	"receiver_org_id" uuid NOT NULL,
	"receiver_site_id" uuid,
	"dispatched_at" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone,
	"proof_reference" text,
	"status" text DEFAULT 'dispatched' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"idempotency_key" text
);
--> statement-breakpoint
ALTER TABLE "receipt_confirmation" ADD CONSTRAINT "receipt_confirmation_transfer_id_transfer_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."transfer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_confirmation" ADD CONSTRAINT "receipt_confirmation_receiver_org_id_organisation_id_fk" FOREIGN KEY ("receiver_org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_exception" ADD CONSTRAINT "reconciliation_exception_transfer_id_transfer_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."transfer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_exception" ADD CONSTRAINT "reconciliation_exception_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_line" ADD CONSTRAINT "transfer_line_transfer_id_transfer_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."transfer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_line" ADD CONSTRAINT "transfer_line_collection_event_id_collection_event_id_fk" FOREIGN KEY ("collection_event_id") REFERENCES "public"."collection_event"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_line" ADD CONSTRAINT "transfer_line_material_version_id_material_version_id_fk" FOREIGN KEY ("material_version_id") REFERENCES "public"."material_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer" ADD CONSTRAINT "transfer_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer" ADD CONSTRAINT "transfer_source_site_id_site_id_fk" FOREIGN KEY ("source_site_id") REFERENCES "public"."site"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer" ADD CONSTRAINT "transfer_receiver_org_id_organisation_id_fk" FOREIGN KEY ("receiver_org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer" ADD CONSTRAINT "transfer_receiver_site_id_site_id_fk" FOREIGN KEY ("receiver_site_id") REFERENCES "public"."site"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "receipt_confirmation_transfer_idx" ON "receipt_confirmation" USING btree ("transfer_id");--> statement-breakpoint
CREATE INDEX "reconciliation_exception_transfer_idx" ON "reconciliation_exception" USING btree ("transfer_id");--> statement-breakpoint
CREATE INDEX "transfer_line_transfer_idx" ON "transfer_line" USING btree ("transfer_id");--> statement-breakpoint
CREATE INDEX "transfer_org_idx" ON "transfer" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "transfer_receiver_idx" ON "transfer" USING btree ("receiver_org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "transfer_idempotency_uq" ON "transfer" USING btree ("idempotency_key") WHERE idempotency_key IS NOT NULL;