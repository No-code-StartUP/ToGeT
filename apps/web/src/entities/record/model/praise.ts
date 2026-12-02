import type { Praise } from "@app/contract";

/** 칭찬 도장 이름. 계약의 `praiseSchema`와 순서가 같습니다. */
export const praiseLabels = {
	on_time: "시간 약속",
	kind: "친절해요",
	beginner_friendly: "초보 환영",
	prepared: "준비물 챙김",
	good_vibes: "분위기 메이커",
} as const satisfies Record<Praise, string>;
