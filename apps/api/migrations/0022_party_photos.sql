CREATE TABLE "party_photos" (
	"id" text PRIMARY KEY NOT NULL,
	"party_id" text NOT NULL,
	"uploader_id" uuid NOT NULL,
	"path" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "party_photos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "party_photos" ADD CONSTRAINT "party_photos_party_id_parties_id_fk" FOREIGN KEY ("party_id") REFERENCES "public"."parties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "party_photos" ADD CONSTRAINT "party_photos_uploader_id_profiles_id_fk" FOREIGN KEY ("uploader_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "party_photos_party_id_idx" ON "party_photos" USING btree ("party_id","created_at");