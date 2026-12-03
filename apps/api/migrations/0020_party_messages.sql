CREATE TABLE "party_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"party_id" text NOT NULL,
	"sender_id" uuid NOT NULL,
	"body" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "party_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "party_messages" ADD CONSTRAINT "party_messages_party_id_parties_id_fk" FOREIGN KEY ("party_id") REFERENCES "public"."parties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "party_messages" ADD CONSTRAINT "party_messages_sender_id_profiles_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "party_messages_party_id_idx" ON "party_messages" USING btree ("party_id","sent_at");--> statement-breakpoint
-- 단체방 실시간 알림. 0010(1:1 대화방)과 같은 방식으로, 웹은 "새 메시지" 신호만 받고 내용은
-- API로 다시 읽습니다. 모임장과 확정된 참여자만 그 모임의 party_messages 변경을 받습니다.
CREATE OR REPLACE FUNCTION public.is_party_participant(party text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
	SELECT EXISTS (
		SELECT 1 FROM public.parties p
		WHERE p.id = party AND p.host_id = (SELECT auth.uid())
	) OR EXISTS (
		SELECT 1 FROM public.party_members m
		WHERE m.party_id = party AND m.user_id = (SELECT auth.uid())
	);
$$;
--> statement-breakpoint
CREATE POLICY "party participants read group messages" ON public.party_messages
	FOR SELECT TO authenticated
	USING (public.is_party_participant(party_id));
--> statement-breakpoint
GRANT SELECT ON public.party_messages TO authenticated;
--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
		AND NOT EXISTS (
			SELECT 1 FROM pg_publication_tables
			WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'party_messages'
		)
	THEN
		ALTER PUBLICATION supabase_realtime ADD TABLE public.party_messages;
	END IF;
END $$;
