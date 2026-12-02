import type { PartySort } from "@app/contract";

/** 모임 목록 정렬 이름. 앞의 것이 기본값입니다. */
export const partySortLabels = {
	latest: "최신순",
	nearby: "가까운순",
	soonest: "일정 빠른순",
} as const satisfies Record<PartySort, string>;
