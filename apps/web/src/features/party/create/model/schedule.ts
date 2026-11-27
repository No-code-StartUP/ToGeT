import { formatPartyDay } from "@/entities/party";
import { dayjs } from "@/shared/lib";

/** 처음 보여줄 모임 시간: 오늘 13–18시. 이미 지났으면 내일 같은 시간. */
export function defaultSchedule() {
	const today = dayjs().hour(13).minute(0).second(0).millisecond(0);
	const start = today.isAfter(dayjs()) ? today : today.add(1, "day");
	return { startsAt: start.toISOString(), endsAt: start.hour(18).toISOString() };
}

/** "오늘 13:00–18:00" */
export function formatScheduleRange(startsAt: string, endsAt: string) {
	return `${formatPartyDay(startsAt)} ${dayjs(startsAt).format("HH:mm")}–${dayjs(endsAt).format("HH:mm")}`;
}

/** 날짜("2026-11-27")와 시각("13:00")을 ISO 문자열로 합칩니다. */
export function toIso(date: string, time: string) {
	return dayjs(`${date}T${time}`).toISOString();
}
