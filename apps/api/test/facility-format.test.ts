import { describe, expect, it } from "vitest";
import { describeFee } from "../src/facility-format";

const fee = (isPaid: boolean, value: string | null, unit: number | null = null) =>
	describeFee({ isPaid, fee: value, feeUnitHours: unit });

describe("describeFee", () => {
	it("reads the common shapes of the public data", () => {
		expect(fee(false, "10000")).toBe("무료");
		expect(fee(true, "94000", 3)).toBe("3시간 94,000원");
		expect(fee(true, "40,000")).toBe("40,000원");
		expect(fee(true, "0")).toBe("무료");
		expect(fee(true, "(평일)150000원+(공휴일)200000원")).toBe("평일 150,000원 / 공휴일 200,000원");
		expect(fee(true, "30000원(평일)+40000원(주말)", 2)).toBe(
			"평일 30,000원 / 주말 40,000원 (2시간 기준)",
		);
		expect(fee(true, "")).toBe("유료 (요금 문의)");
		expect(fee(true, "시간당 5천원, 야간 별도")).toBe("시간당 5천원, 야간 별도");
	});
});
