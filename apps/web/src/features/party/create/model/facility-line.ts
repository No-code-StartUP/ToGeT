import type { Facility } from "@/entities/facility";

/** 검색 결과 한 줄. 예: "행신동 · 도보 6분 · 최대 12명 · 무료" */
export function facilitySummaryLine(facility: Facility) {
	return [
		facility.area,
		facility.access,
		facility.capacity ? `최대 ${facility.capacity}명` : null,
		facility.feeText,
	]
		.filter(Boolean)
		.join(" · ");
}
