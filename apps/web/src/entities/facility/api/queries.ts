import type { FacilitySort, PartyCategory, Sport } from "@app/contract";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

/**
 * 목적(운동이면 종목까지)에 맞는 공공시설을 내 장소에서 가까운 순서로 다섯 곳.
 * `minCapacity`를 주면 그보다 작은 곳은 빠집니다(수용 인원을 모르는 곳은 남음).
 */
export function useFacilitiesQuery(
	category: PartyCategory | undefined,
	options: { sport?: Sport; minCapacity?: number; sort?: FacilitySort } = {},
) {
	return useQuery({
		...orpc.facility.list.queryOptions({ input: { category, limit: 5, ...options } }),
		enabled: category !== undefined,
	});
}

/** 시설 하나의 이용 정보. */
export function useFacilityQuery(id: string | null | undefined) {
	return useQuery({
		...orpc.facility.get.queryOptions({ input: { id: id ?? "" } }),
		enabled: !!id,
	});
}
