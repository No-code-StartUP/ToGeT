import { oc } from "@orpc/contract";
import { z } from "zod";
import { partyCategorySchema } from "./party-category";

export {
	type PartyCategory,
	partyCategorySchema,
	type Sport,
	sportSchema,
} from "./party-category";

/** 공공시설에서 이웃을 모으는 모임 하나. */
export const partySchema = z.object({
	id: z.string(),
	title: z.string().trim().min(1, "제목을 입력해주세요").max(60, "60자 이내로 입력해주세요"),
	category: partyCategorySchema,
	/** 모임을 연 사람. 내 모임인지는 `hostId`를 내 id와 비교합니다. */
	hostId: z.string(),
	/** 모임을 연 사람의 닉네임. */
	hostName: z.string(),
	facilityId: z.string().nullable(),
	/** 모임 장소(공공시설 이름과 공간). */
	place: z.string(),
	description: z.string().trim().max(500, "500자 이내로 입력해주세요"),
	startsAt: z.iso.datetime(),
	endsAt: z.iso.datetime(),
	memberCount: z.number().int().min(0),
	capacity: z
		.number({ message: "모집 인원을 입력해주세요" })
		.int("모집 인원은 정수로 입력해주세요")
		.min(2, "나를 포함해 2명 이상이어야 해요")
		.max(20, "20명까지 모을 수 있어요"),
	tags: z
		.array(z.string().trim().min(1).max(10, "태그는 10자 이내로 입력해주세요"))
		.max(5, "태그는 5개까지 달 수 있어요"),
	createdAt: z.iso.datetime(),
});

export type Party = z.infer<typeof partySchema>;

/** 모임 글 등록 입력. 웹 폼도 이 스키마로 검증합니다. */
export const partyCreateInputSchema = partySchema
	.pick({
		title: true,
		category: true,
		description: true,
		startsAt: true,
		endsAt: true,
		capacity: true,
		tags: true,
	})
	.extend({
		facilityId: z
			.string({ message: "모임할 시설을 골라주세요" })
			.min(1, "모임할 시설을 골라주세요"),
	})
	.refine((input) => input.endsAt > input.startsAt, {
		message: "끝나는 시간이 시작 시간보다 늦어야 해요",
		path: ["endsAt"],
	});

export type PartyCreateInput = z.infer<typeof partyCreateInputSchema>;

export const partyContract = {
	list: oc
		.route({ method: "GET", path: "/parties", summary: "List parties", tags: ["parties"] })
		.input(z.object({ category: partyCategorySchema.optional() }))
		.output(z.array(partySchema)),
	create: oc
		.route({ method: "POST", path: "/parties", summary: "Create a party", tags: ["parties"] })
		.errors({ NOT_FOUND: { message: "Facility not found" } })
		.input(partyCreateInputSchema)
		.output(partySchema),
};
