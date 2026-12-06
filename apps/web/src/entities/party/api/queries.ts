import type { PartyCategory, PartySort } from "@app/contract";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

export function usePartiesQuery(category?: PartyCategory, sort?: PartySort) {
	return useQuery(orpc.party.list.queryOptions({ input: { category, sort } }));
}

/** 내가 열었거나 참여·신청한 모임. 다가오는 모임이 먼저, 끝난 모임은 뒤에. */
export function useMyPartiesQuery() {
	return useQuery(orpc.party.mine.queryOptions());
}

/** 모임 상세: 참여자, 장소 정보, 나와의 관계(host/member/none). */
export function usePartyQuery(id: string) {
	return useQuery(orpc.party.get.queryOptions({ input: { id } }));
}
