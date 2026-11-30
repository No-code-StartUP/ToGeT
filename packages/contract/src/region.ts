import { oc } from "@orpc/contract";
import { z } from "zod";

/**
 * 내 장소로 고를 수 있는 지역. 공공시설 데이터에 있는 시·군·구와 동이고, 기준점은
 * 그 안 시설들의 평균 위치입니다.
 */
export const sigunguSchema = z.object({
	sido: z.string(),
	/** 예: "고양시 덕양구", "중구" */
	sigungu: z.string(),
	/** 화면에 보일 이름. 같은 이름이 여러 시도에 있으면 시도를 붙입니다. 예: "서울 중구" */
	label: z.string(),
	facilityCount: z.number().int(),
});

export const dongSchema = z.object({
	dong: z.string(),
	facilityCount: z.number().int(),
});

export const regionContract = {
	sigungus: oc
		.route({ method: "GET", path: "/regions", summary: "Cities and districts", tags: ["regions"] })
		.output(z.array(sigunguSchema)),
	dongs: oc
		.route({
			method: "GET",
			path: "/regions/dongs",
			summary: "Neighborhoods of a district",
			tags: ["regions"],
		})
		.input(z.object({ sido: z.string(), sigungu: z.string() }))
		.output(z.array(dongSchema)),
};

/** 내 장소 바꾸기. 동을 안 고르면 시·군·구 전체가 기준입니다. */
export const placeUpdateInputSchema = z.object({
	sido: z.string().min(1),
	sigungu: z.string().min(1),
	dong: z.string().min(1).optional(),
});
