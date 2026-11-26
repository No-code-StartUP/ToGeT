import { oc } from "@orpc/contract";
import { z } from "zod";

/** 모임팟의 목적. 홈의 목적별 필터가 이 값으로 나뉩니다. */
export const partyCategorySchema = z.enum(["sports", "study", "music", "culture"]);

export type PartyCategory = z.infer<typeof partyCategorySchema>;

/** 공공시설에서 이웃을 모으는 모임 하나. */
export const partySchema = z.object({
	id: z.string(),
	title: z.string().trim().min(1, "모임 이름을 입력해주세요").max(60, "60자 이내로 입력해주세요"),
	category: partyCategorySchema,
	/** 모임을 연 사람의 닉네임. */
	hostName: z.string(),
	/** 모임 장소(공공시설 이름과 공간). */
	place: z.string(),
	startsAt: z.iso.datetime(),
	endsAt: z.iso.datetime(),
	memberCount: z.number().int().min(0),
	capacity: z.number().int().min(1),
	tags: z.array(z.string()),
	createdAt: z.iso.datetime(),
});

export type Party = z.infer<typeof partySchema>;

export const partyContract = {
	list: oc
		.route({ method: "GET", path: "/parties", summary: "List parties", tags: ["parties"] })
		.input(z.object({ category: partyCategorySchema.optional() }))
		.output(z.array(partySchema)),
};
