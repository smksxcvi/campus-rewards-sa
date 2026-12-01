CREATE TABLE "recovery_confirmation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transfer_id" uuid NOT NULL,
	"org_id" uuid NOT NULL,
	"outcome" text NOT NULL,
	"confirmed_amount" numeric(18, 6),
	"weight_unit" text DEFAULT 'kg' NOT NULL,
	"proof_reference" text,
	"confirmed_by" uuid,
	"confirmed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"note" text,
	CONSTRAINT "recovery_confirmation_transfer_id_unique" UNIQUE("transfer_id")
);
--> statement-breakpoint
ALTER TABLE "recovery_confirmation" ADD CONSTRAINT "recovery_confirmation_transfer_id_transfer_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."transfer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recovery_confirmation" ADD CONSTRAINT "recovery_confirmation_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recovery_confirmation_transfer_idx" ON "recovery_confirmation" USING btree ("transfer_id");