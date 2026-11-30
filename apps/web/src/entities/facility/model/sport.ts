import type { Sport } from "@app/contract";

/** 운동 종목 칩에 보이는 이름. 계약의 `sportSchema`와 순서가 같습니다. */
export const sportLabels = {
	badminton: "배드민턴",
	soccer: "축구·풋살",
	tennis: "테니스",
	table_tennis: "탁구",
	basketball: "농구",
	baseball: "야구",
	jokgu: "족구",
	volleyball: "배구",
	golf: "골프·게이트볼",
	swimming: "수영",
	indoor: "체육관·실내",
	other: "기타 운동",
} as const satisfies Record<Sport, string>;
