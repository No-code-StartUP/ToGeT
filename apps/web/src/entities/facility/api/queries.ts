import type { PartyCategory, Sport } from "@app/contract";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

/** 목적(운동이면 종목까지)에 맞는 공공시설을 내 장소에서 가까운 순서로 다섯 곳 가져옵니다. */
export function useFacilitiesQuery(category: PartyCategory | undefined, sport?: Sport) {
	return useQuery({
		...orpc.facility.list.queryOptions({ input: { category, sport, limit: 5 } }),
		enabled: category !== undefined,
	});
}
