import type { Party } from "@app/contract";
import { dayjs } from "@/shared/lib";

/** 오늘과의 거리에 따라 "오늘", "내일", "토요일", "12월 3일"로 씁니다. */
export function formatPartyDay(iso: string) {
	const date = dayjs(iso);
	const days = date.startOf("day").diff(dayjs().startOf("day"), "day");
	if (days === 0) return "오늘";
	if (days === 1) return "내일";
	if (days > 1 && days < 7) return date.format("dddd");
	return date.format("M월 D일");
}

/** "오늘 13–18시", "내일 14–17시", "토요일 13–15시"처럼 일정을 짧게 씁니다. */
export function formatPartySchedule({ startsAt, endsAt }: Pick<Party, "startsAt" | "endsAt">) {
	return `${formatPartyDay(startsAt)} ${dayjs(startsAt).format("H")}–${dayjs(endsAt).format("H")}시`;
}
