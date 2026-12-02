-- 채팅 실시간 알림. 웹은 Supabase Realtime으로 "새 메시지가 들어왔다"는 신호만 받고,
-- 내용은 늘 API로 다시 불러옵니다. Realtime은 RLS를 따르므로, 대화방에 속한 두 사람만
-- 그 방의 chat_messages 변경을 받도록 읽기 정책을 둡니다.

-- 방에 속한 사람인지(참여하려는 사람이거나 그 모임의 모임장). RLS를 우회해 확인합니다.
CREATE OR REPLACE FUNCTION public.is_chat_participant(room text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
	SELECT EXISTS (
		SELECT 1
		FROM public.chat_rooms r
		JOIN public.parties p ON p.id = r.party_id
		WHERE r.id = room
			AND (r.guest_id = (SELECT auth.uid()) OR p.host_id = (SELECT auth.uid()))
	);
$$;
--> statement-breakpoint
DROP POLICY IF EXISTS "chat participants read messages" ON public.chat_messages;
--> statement-breakpoint
CREATE POLICY "chat participants read messages" ON public.chat_messages
	FOR SELECT TO authenticated
	USING (public.is_chat_participant(room_id));
--> statement-breakpoint
-- Supabase에만 있는 발행(publication)입니다. 테스트용 DB처럼 없으면 건너뜁니다.
DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
		AND NOT EXISTS (
			SELECT 1 FROM pg_publication_tables
			WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'chat_messages'
		)
	THEN
		ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
	END IF;
END $$;
