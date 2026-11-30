import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

/** 모임의 대화방. 처음 열면 서버가 방을 만듭니다. */
export function useChatRoomQuery(partyId: string) {
	return useQuery(orpc.chat.room.queryOptions({ input: { partyId } }));
}
