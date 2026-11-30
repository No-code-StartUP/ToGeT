/** 공공데이터의 요금 칸을 사람이 읽는 말로 바꿉니다. */

const won = (digits: string) => `${Number(digits).toLocaleString("ko-KR")}원`;

/**
 * 예: 무료 → "무료", ("94000", 3) → "3시간 94,000원",
 * "(평일)10000+(주말)12000" → "평일 10,000원 / 주말 12,000원",
 * 숫자로 못 읽는 글 → 그대로(40자까지), 유료인데 비어 있으면 "유료 (요금 문의)".
 */
export function describeFee(facility: {
	isPaid: boolean;
	fee: string | null;
	feeUnitHours: number | null;
}): string {
	if (!facility.isPaid) return "무료";
	const raw = (facility.fee ?? "").replaceAll(",", "").replaceAll("원", "").trim();
	if (!raw) return "유료 (요금 문의)";
	const unit = facility.feeUnitHours ? `${facility.feeUnitHours}시간 ` : "";

	if (/^\d+$/.test(raw)) return Number(raw) === 0 ? "무료" : `${unit}${won(raw)}`;

	// "(평일)10000" 또는 "10000(평일)"이 +로 이어진 꼴.
	const parts = raw.split("+").map((part) => {
		const m =
			part.trim().match(/^\(([^)]+)\)\s*(\d+)$/) ?? part.trim().match(/^(\d+)\s*\(([^)]+)\)$/);
		if (!m) return null;
		return /^\d+$/.test(m[1] ?? "") ? { label: m[2], amount: m[1] } : { label: m[1], amount: m[2] };
	});
	if (parts.every((p) => p !== null)) {
		const text = parts.map((p) => `${p?.label} ${won(p?.amount ?? "0")}`).join(" / ");
		return unit ? `${text} (${unit.trim()} 기준)` : text;
	}
	const text = (facility.fee ?? "").trim();
	return text.length > 40 ? `${text.slice(0, 39)}…` : text;
}
