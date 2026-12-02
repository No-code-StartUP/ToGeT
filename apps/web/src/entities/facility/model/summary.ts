import type { Facility } from "./types";

/** 카드 둘째 줄. 예: "최대 12명 · 무료 · 평일 09:00–18:00" */
export function facilitySummary(facility: Facility) {
	return [
		facility.capacity ? `최대 ${facility.capacity}명` : null,
		facility.feeText,
		facility.weekdayHours ? `평일 ${facility.weekdayHours}` : null,
	]
		.filter(Boolean)
		.join(" · ");
}
