import { oc } from "@orpc/contract";
import { z } from "zod";
import { partyCategorySchema, sportSchema } from "./party-category";

/** 모임을 열 수 있는 공공시설. 목록은 내 장소에서 가까운 순서입니다. */
export const facilitySchema = z.object({
	id: z.string(),
	/** 빌리는 공간. 예: "행신도서관 동아리실" */
	name: z.string(),
	/** 그 공간이 있는 건물. 예: "행신도서관" */
	venue: z.string(),
	/** 공공데이터의 시설 유형. 예: "회의실", "배드민턴장" */
	type: z.string(),
	/** 대표 모임 목적. 주차장처럼 모임 장소가 아니면 null(검색으로만 찾음). */
	category: partyCategorySchema.nullable(),
	/** 운동 시설의 종목. 운동이 아니면 null. */
	sport: sportSchema.nullable(),
	/** 동네 이름. 예: "행신동", 동을 모르면 "고양시 덕양구" */
	area: z.string(),
	address: z.string(),
	/** 내 장소에서 직선거리(m). */
	distanceMeters: z.number().int().min(0),
	/** 거리를 사람이 읽는 말로. 예: "도보 6분", "3.2km" */
	access: z.string(),
});

export type Facility = z.infer<typeof facilitySchema>;

export const facilityListInputSchema = z.object({
	category: partyCategorySchema.optional(),
	/** 운동 종목. `category`가 sports일 때 씁니다. */
	sport: sportSchema.optional(),
	/** 이름·건물·유형·주소에 들어간 글자. */
	query: z.string().trim().max(30).optional(),
	// REST(쿼리 문자열)에서도 받을 수 있게 숫자로 바꿉니다.
	limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const facilityContract = {
	list: oc
		.route({
			method: "GET",
			path: "/facilities",
			summary: "Nearby facilities",
			tags: ["facilities"],
		})
		.input(facilityListInputSchema)
		.output(z.array(facilitySchema)),
};
