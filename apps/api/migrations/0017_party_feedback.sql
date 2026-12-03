CREATE TABLE "party_feedback" (
	"party_id" text NOT NULL,
	"from_user_id" uuid NOT NULL,
	"to_user_id" uuid NOT NULL,
	"no_show" boolean DEFAULT false NOT NULL,
	"praises" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"concerns" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "party_feedback_party_id_from_user_id_to_user_id_pk" PRIMARY KEY("party_id","from_user_id","to_user_id"),
	CONSTRAINT "party_feedback_not_self_check" CHECK ("party_feedback"."from_user_id" <> "party_feedback"."to_user_id")
);
--> statement-breakpoint
ALTER TABLE "party_feedback" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "party_feedback" ADD CONSTRAINT "party_feedback_party_id_parties_id_fk" FOREIGN KEY ("party_id") REFERENCES "public"."parties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "party_feedback" ADD CONSTRAINT "party_feedback_from_user_id_profiles_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "party_feedback" ADD CONSTRAINT "party_feedback_to_user_id_profiles_id_fk" FOREIGN KEY ("to_user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "party_feedback_to_user_id_idx" ON "party_feedback" USING btree ("to_user_id");