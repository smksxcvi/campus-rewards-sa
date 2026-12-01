CREATE TABLE "redemption" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"participant_ref" uuid NOT NULL,
	"reward_catalogue_id" uuid NOT NULL,
	"ledger_entry_id" uuid,
	"points_spent" integer NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"fulfilled_by" uuid,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"fulfilled_at" timestamp with time zone,
	"fulfilment_note" text
);
--> statement-breakpoint
CREATE TABLE "reward_catalogue" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid,
	"reward_code" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"reward_type" text DEFAULT 'practical' NOT NULL,
	"points_cost" integer NOT NULL,
	"stock_quantity" integer DEFAULT 0 NOT NULL,
	"redemption_limit_per_participant" integer,
	"valid_from" timestamp with time zone DEFAULT now() NOT NULL,
	"valid_to" timestamp with time zone,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reward_ledger_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"participant_ref" uuid NOT NULL,
	"reward_rule_version_id" uuid,
	"source_event_id" uuid,
	"entry_type" text NOT NULL,
	"value" numeric(18, 6) NOT NULL,
	"currency" text DEFAULT 'ZAR' NOT NULL,
	"actor_id" uuid,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reversal_of_id" uuid,
	"reason" text
);
--> statement-breakpoint
CREATE TABLE "reward_rule_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rule_code" text NOT NULL,
	"version" integer NOT NULL,
	"trigger_event" text NOT NULL,
	"calculation" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"funding_source_ref" text,
	"eligibility" jsonb DEFAULT '{}'::jsonb,
	"effective_from" timestamp with time zone NOT NULL,
	"effective_to" timestamp with time zone,
	"approval_status" text DEFAULT 'draft' NOT NULL,
	"approved_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "redemption" ADD CONSTRAINT "redemption_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemption" ADD CONSTRAINT "redemption_reward_catalogue_id_reward_catalogue_id_fk" FOREIGN KEY ("reward_catalogue_id") REFERENCES "public"."reward_catalogue"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemption" ADD CONSTRAINT "redemption_ledger_entry_id_reward_ledger_entry_id_fk" FOREIGN KEY ("ledger_entry_id") REFERENCES "public"."reward_ledger_entry"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemption" ADD CONSTRAINT "redemption_fulfilled_by_user_account_id_fk" FOREIGN KEY ("fulfilled_by") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_catalogue" ADD CONSTRAINT "reward_catalogue_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_ledger_entry" ADD CONSTRAINT "reward_ledger_entry_org_id_organisation_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_ledger_entry" ADD CONSTRAINT "reward_ledger_entry_reward_rule_version_id_reward_rule_version_id_fk" FOREIGN KEY ("reward_rule_version_id") REFERENCES "public"."reward_rule_version"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_ledger_entry" ADD CONSTRAINT "reward_ledger_entry_source_event_id_collection_event_id_fk" FOREIGN KEY ("source_event_id") REFERENCES "public"."collection_event"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_ledger_entry" ADD CONSTRAINT "reward_ledger_entry_actor_id_user_account_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_rule_version" ADD CONSTRAINT "reward_rule_version_approved_by_user_account_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."user_account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "redemption_participant_idx" ON "redemption" USING btree ("participant_ref");--> statement-breakpoint
CREATE UNIQUE INDEX "reward_catalogue_code_version_uq" ON "reward_catalogue" USING btree ("reward_code","version");--> statement-breakpoint
CREATE INDEX "reward_ledger_participant_idx" ON "reward_ledger_entry" USING btree ("participant_ref","occurred_at");--> statement-breakpoint
CREATE INDEX "reward_ledger_org_idx" ON "reward_ledger_entry" USING btree ("org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reward_ledger_source_event_uq" ON "reward_ledger_entry" USING btree ("source_event_id") WHERE source_event_id IS NOT NULL AND entry_type = 'earned';--> statement-breakpoint
CREATE UNIQUE INDEX "reward_rule_version_code_version_uq" ON "reward_rule_version" USING btree ("rule_code","version");