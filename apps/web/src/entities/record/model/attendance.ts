import type { Attendance } from "@app/contract";

/** 3번 이상 함께해야 출석률(%)을 보여줍니다. 1/1이 100%로 과장되지 않게. */
const MIN_FOR_RATE = 3;

/** "23/24", 기록이 없으면 null. */
export function attendanceCount({ attended, total }: Attendance) {
	return total === 0 ? null : `${attended}/${total}`;
}

/** "96%", 횟수가 적으면 null. */
export function attendanceRate({ attended, total }: Attendance) {
	return total < MIN_FOR_RATE ? null : `${Math.round((attended / total) * 100)}%`;
}
