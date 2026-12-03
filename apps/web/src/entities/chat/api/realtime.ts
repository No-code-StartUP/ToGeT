import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { orpc, supabase } from "@/shared/api";

/**
 * 대화방에 새 메시지가 들어오면(Supabase Realtime, RLS로 방 참여자만 받음) 대화방과
 * 대화 목록을 다시 불러옵니다. 내용은 늘 API로 읽고, Realtime은 신호로만 씁니다.
 */
export function useChatRealtime(roomId: string) {
	const queryClient = useQueryClient();
	useEffect(() => {
		const channel = supabase
			.channel(`chat:${roomId}`)
			.on(
				"postgres_changes",
				{
					event: "INSERT",
					schema: "public",
					table: "chat_messages",
					filter: `room_id=eq.${roomId}`,
				},
				() => {
					queryClient.invalidateQueries({
						queryKey: orpc.chat.room.queryKey({ input: { roomId } }),
					});
					queryClient.invalidateQueries({ queryKey: orpc.chat.rooms.key() });
				},
			)
			.subscribe();
		return () => {
			supabase.removeChannel(channel);
		};
	}, [roomId, queryClient]);
}

/** 단체방에 새 메시지가 들어오면(RLS로 모임장과 확정된 참여자만 받음) 단체방과 목록을 다시 불러옵니다. */
export function useGroupRealtime(partyId: string) {
	const queryClient = useQueryClient();
	useEffect(() => {
		const channel = supabase
			.channel(`group:${partyId}`)
			.on(
				"postgres_changes",
				{
					event: "INSERT",
					schema: "public",
					table: "party_messages",
					filter: `party_id=eq.${partyId}`,
				},
				() => {
					queryClient.invalidateQueries({
						queryKey: orpc.chat.group.queryKey({ input: { partyId } }),
					});
					queryClient.invalidateQueries({ queryKey: orpc.chat.groups.key() });
				},
			)
			.subscribe();
		return () => {
			supabase.removeChannel(channel);
		};
	}, [partyId, queryClient]);
}
