import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

/**
 * 대화방 하나. 새 메시지는 `useChatRealtime`이 알려주고, 혹시 신호를 놓쳐도
 * 10초마다 다시 확인합니다.
 */
export function useChatRoomQuery(roomId: string) {
	return useQuery(orpc.chat.room.queryOptions({ input: { roomId }, refetchInterval: 10_000 }));
}

/** 내 대화 목록(최근 순). `partyId`를 주면 그 모임의 대화만. */
export function useChatRoomsQuery(partyId?: string) {
	return useQuery(orpc.chat.rooms.queryOptions({ input: { partyId }, refetchInterval: 15_000 }));
}
