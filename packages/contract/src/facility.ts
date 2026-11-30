import { oc } from "@orpc/contract";
import { z } from "zod";
import { partyCategorySchema } from "./party-category";

/** 모임을 열 수 있는 공공시설. 목록은 내 장소에서 가까운 순서입니다. */
export const facilitySchema = z.object({
	id: z.string(),
	name: z.string(),
	category: partyCategorySchema,
	/** 동네 이름. 예: "행신동", "행신동 주변" */
	area: z.string(),
	/** 내 장소에서 가는 방법. 예: "도보 6분" */
	access: z.string(),
	/** 시설 특징. 예: "배드민턴 코트" */
	feature: z.string().nullable(),
});

export type Facility = z.infer<typeof facilitySchema>;

export const facilityContract = {
	list: oc
		.route({ method: "GET", path: "/facilities", summary: "List facilities", tags: ["facilities"] })
		.input(z.object({ category: partyCategorySchema.optional() }))
		.output(z.array(facilitySchema)),
};
