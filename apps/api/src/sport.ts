import type { Sport } from "@app/contract";

/**
 * 운동 종목을 알아보는 낱말. 위에서부터 처음 맞는 것을 씁니다.
 * 시설 분류(`scripts/lib/facility-rows.ts`)와 AI 추천(모임 글에서 종목 짐작)이 함께 씁니다.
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

/** 글에 나온 첫 종목. 없으면 null. */
export function sportFromText(text: string): Sport | null {
	return SPORT_RULES.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}
