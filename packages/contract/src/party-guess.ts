import type { PartyCategory, Sport } from "./party-category";

/**
 * 운동 종목을 알아보는 낱말. 위에서부터 처음 맞는 것을 씁니다.
 * 시설 분류(api의 `scripts/lib/facility-rows.ts`)와 모임 글 짐작이 함께 씁니다.
 */
export const SPORT_RULES: [Sport, RegExp][] = [
	["badminton", /배드민|배드맨/],
	["soccer", /축구|풋살/],
	["tennis", /테니스/],
	["table_tennis", /탁구/],
	["basketball", /농구/],
	["baseball", /야구/],
	["jokgu", /족구/],
	["volleyball", /배구/],
	["golf", /골프|게이트볼/],
	["swimming", /수영/],
	["indoor", /체육관|체육센터|헬스|피트니스|요가|필라테스|댄스|GX|에어로빅|체력단련|볼링|스쿼시/],
];

/**
 * 사람이 쓴 모임 글에서 목적을 알아보는 낱말(시설 이름이 아니라 "토익 스터디 하실 분" 같은 글).
 * 운동은 종목 낱말이 먼저 맞으면 운동입니다. "산책"의 "책"처럼 다른 말에 끼는 낱말은 피합니다.
 */
const CATEGORY_RULES: [PartyCategory, RegExp][] = [
	["sports", /운동|러닝|런닝|조깅|클라이밍|스포츠/],
	[
		"study",
		/스터디|공부|토익|토플|오픽|자격증|시험|독서|북클럽|책\s?읽|책\s?모임|회의|세미나|모각코|코딩|어학|영어|회화/,
	],
	["stage", /공연|연극|뮤지컬|버스킹|무대|발표회/],
	["practice", /밴드|합주|노래|보컬|악기|피아노|합창|연주|기타\s?(연습|치)/],
	["craft", /공방|공예|뜨개|그림|드로잉|미술|도자기|캘리|베이킹|쿠킹|요리|만들기/],
	["outdoor", /캠핑|산책|피크닉|소풍|등산|트레킹|플로깅|바베큐|바비큐|야외|공원/],
	["gathering", /보드게임|파티|소모임|친목|네트워킹|강연|행사|반상회|수다/],
];

const firstMatch = <T>(rules: [T, RegExp][], text: string) =>
	rules.find(([, pattern]) => pattern.test(text))?.[0] ?? null;

/** 글에 나온 첫 종목. 없으면 null. */
export function sportFromText(text: string): Sport | null {
	return firstMatch(SPORT_RULES, text);
}

/** 모임 글로 짐작한 목적. 종목이 나오면 운동. 모르면 null. */
export function categoryFromText(text: string): PartyCategory | null {
	return sportFromText(text) ? "sports" : firstMatch(CATEGORY_RULES, text);
}
