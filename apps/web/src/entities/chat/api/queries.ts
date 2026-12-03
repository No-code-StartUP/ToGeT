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

/** 모임 단체방. 새 메시지는 `useGroupRealtime`이 알려주고, 놓쳐도 10초마다 다시 확인합니다. */
export function useGroupRoomQuery(partyId: string) {
	return useQuery(orpc.chat.group.queryOptions({ input: { partyId }, refetchInterval: 10_000 }));
}

/** 내가 들어가 있는 단체방(최근 순). */
export function useGroupRoomsQuery() {
	return useQuery(orpc.chat.groups.queryOptions({ refetchInterval: 15_000 }));
}
