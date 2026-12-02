import type { PartyCategory, PartySort } from "@app/contract";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

export function usePartiesQuery(category?: PartyCategory, sort?: PartySort) {
	return useQuery(orpc.party.list.queryOptions({ input: { category, sort } }));
}

/** 모임 상세: 참여자, 장소 정보, 나와의 관계(host/member/none). */
export function usePartyQuery(id: string) {
	return useQuery(orpc.party.get.queryOptions({ input: { id } }));
}
