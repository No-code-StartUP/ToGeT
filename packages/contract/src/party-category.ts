import { z } from "zod";

/**
 * 모임팟의 목적. 공공시설 데이터의 공간 종류에 맞춰 나눴습니다. 홈의 목적별 필터와
 * 시설 추천이 이 값으로 나뉘고, 시설은 이 중 대표 분류 하나를 가집니다.
 *
 * - sports: 구장·코트·체육관
 * - study: 회의실·강의실·세미나실·도서관
 * - gathering: 강당·다목적실·시청각실 (강연, 행사, 동네 소모임)
 * - stage: 공연장·소극장·아트홀 (공연, 발표회)
 * - practice: 음악 연습실·합주실·녹음실 (밴드 합주, 노래·악기 연습)
 * - craft: 전시실·공예실·쿠킹실·미디어실·체험실
 * - outdoor: 캠핑장·공원·광장
 */
export const partyCategorySchema = z.enum(
	["sports", "study", "gathering", "stage", "practice", "craft", "outdoor"],
	{ message: "무엇을 함께 할지 골라주세요" },
);

export type PartyCategory = z.infer<typeof partyCategorySchema>;

/** 운동 시설의 종목. 시설 유형과 이름에서 정합니다. */
export const sportSchema = z.enum([
	"badminton",
	"soccer",
	"tennis",
	"table_tennis",
	"basketball",
	"baseball",
	"jokgu",
	"volleyball",
	"golf",
	"swimming",
	"indoor",
	"other",
]);

export type Sport = z.infer<typeof sportSchema>;
