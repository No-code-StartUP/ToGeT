import type { PartyCategory } from "@app/contract";

/** 목적별 필터와 카드에 보이는 이름. 계약의 `partyCategorySchema`와 순서가 같습니다. */
export const partyCategoryLabels = {
	sports: "운동",
	study: "공부",
	music: "음악",
	culture: "문화",
} as const satisfies Record<PartyCategory, string>;
