ALTER TABLE "visits" ADD COLUMN "party_id" text;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_party_id_parties_id_fk" FOREIGN KEY ("party_id") REFERENCES "public"."parties"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_user_id_party_id_unique" UNIQUE("user_id","party_id");