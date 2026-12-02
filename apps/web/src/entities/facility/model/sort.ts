import type { FacilitySort } from "@app/contract";

/** 시설 목록 정렬 이름. 앞의 것이 기본값입니다. */
export const facilitySortLabels = {
	distance: "거리순",
	rating: "별점순",
} as const satisfies Record<FacilitySort, string>;
