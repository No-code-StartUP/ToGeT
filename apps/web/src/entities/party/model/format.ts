import type { Party } from "@app/contract";
import { dayjs } from "@/shared/lib";

/** "오늘 13–18시", "내일 14–17시", "토요일 13–15시"처럼 일정을 짧게 씁니다. */
export function formatPartySchedule({ startsAt, endsAt }: Pick<Party, "startsAt" | "endsAt">) {
	const start = dayjs(startsAt);
	const end = dayjs(endsAt);
	const days = start.startOf("day").diff(dayjs().startOf("day"), "day");
	const day =
		days === 0
			? "오늘"
			: days === 1
				? "내일"
				: days < 7
					? start.format("dddd")
					: start.format("M월 D일");
	return `${day} ${start.format("H")}–${end.format("H")}시`;
}
