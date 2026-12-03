import type { PartyCategory } from "@app/contract";

/** 목적별 필터와 카드에 보이는 이름. 계약의 `partyCategorySchema`와 순서가 같습니다. */
export const partyCategoryLabels = {
	sports: "운동",
	study: "스터디·회의",
	gathering: "소모임·행사",
	stage: "공연·무대",
	practice: "연습·합주",
	craft: "취미·공방",
	outdoor: "야외·캠핑",
} as const satisfies Record<PartyCategory, string>;
