CREATE TABLE "party_requests" (
	"party_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "party_requests_party_id_user_id_pk" PRIMARY KEY("party_id","user_id"),
	CONSTRAINT "party_requests_status_check" CHECK ("party_requests"."status" in ('pending', 'rejected'))
);
--> statement-breakpoint
ALTER TABLE "party_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "parties" ADD COLUMN "join_mode" text DEFAULT 'approval' NOT NULL;--> statement-breakpoint
ALTER TABLE "parties" ADD COLUMN "meeting_point" text;--> statement-breakpoint
-- 이미 열린 모임은 지금까지처럼 바로 참여로 둡니다. 새 모임의 기본값만 승인제입니다.
UPDATE "parties" SET "join_mode" = 'instant';--> statement-breakpoint
ALTER TABLE "party_requests" ADD CONSTRAINT "party_requests_party_id_parties_id_fk" FOREIGN KEY ("party_id") REFERENCES "public"."parties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "party_requests" ADD CONSTRAINT "party_requests_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "party_requests_user_id_idx" ON "party_requests" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "chat_rooms" DROP COLUMN "appointment_at";--> statement-breakpoint
ALTER TABLE "chat_rooms" DROP COLUMN "appointment_spot";--> statement-breakpoint
ALTER TABLE "parties" ADD CONSTRAINT "parties_join_mode_check" CHECK ("parties"."join_mode" in ('instant', 'approval'));