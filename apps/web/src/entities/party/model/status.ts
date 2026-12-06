import type { Party } from "./types";

/** 모임 상태. 끝남 → 진행 중 → 마감(정원 참) → 모집 중 순서로 정합니다. */
export type PartyStatus = "recruiting" | "full" | "ongoing" | "ended";

export const partyStatusLabels: Record<PartyStatus, string> = {
	recruiting: "모집 중",
	full: "모집 마감",
	ongoing: "진행 중",
	ended: "끝난 모임",
};

export function partyStatus(
	party: Pick<Party, "startsAt" | "endsAt" | "memberCount" | "capacity">,
	now = Date.now(),
): PartyStatus {
	if (Date.parse(party.endsAt) <= now) return "ended";
	if (Date.parse(party.startsAt) <= now) return "ongoing";
	if (party.memberCount >= party.capacity) return "full";
	return "recruiting";
}
