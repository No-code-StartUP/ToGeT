import { oc } from "@orpc/contract";
import { z } from "zod";
import { attendanceSchema, praiseCountSchema } from "./feedback";

/** 내가 다녀온 시설 한 번. */
export const visitSchema = z.object({
	id: z.string(),
	facilityId: z.string(),
	facilityName: z.string(),
	visitedOn: z.iso.date(),
	/** 누구와 무엇을 했는지. 예: "셔틀러님과 단식" */
	note: z.string(),
});

export type Visit = z.infer<typeof visitSchema>;

/** 다녀온 시설에 남기는 별점(1~5)과 한 줄 흔적. */
export const reviewSchema = z.object({
	id: z.string(),
	facilityId: z.string(),
	rating: z
		.number({ message: "별점을 골라주세요" })
		.int()
		.min(1, "별점을 골라주세요")
		.max(5, "별점은 5점까지예요"),
	body: z
		.string()
		.trim()
		.min(1, "시설에 대한 흔적을 남겨주세요")
		.max(300, "300자 이내로 입력해주세요"),
	createdAt: z.iso.datetime(),
});

export type Review = z.infer<typeof reviewSchema>;

export const recordOverviewSchema = z.object({
	/** 함께한 모임 중 나온 횟수 / 전체. */
	attendance: attendanceSchema,
	/** 출석해서 도장을 찍은 시설과 횟수. 많이 간 순서. */
	stamps: z.array(
		z.object({ facilityId: z.string(), facilityName: z.string(), count: z.number().int().min(1) }),
	),
	/** 이웃에게 받은 칭찬. 많은 순서. */
	praises: z.array(praiseCountSchema),
	neighborCount: z.number().int().min(0),
	facilityCount: z.number().int().min(0),
	/** 아직 흔적을 남기지 않은 가장 최근 시설. 모두 남겼으면 null. */
	reviewTarget: z.object({ facilityId: z.string(), facilityName: z.string() }).nullable(),
	visits: z.array(visitSchema),
});

export type RecordOverview = z.infer<typeof recordOverviewSchema>;

export const reviewCreateInputSchema = reviewSchema.pick({
	facilityId: true,
	rating: true,
	body: true,
});

export const recordContract = {
	overview: oc
		.route({ method: "GET", path: "/records", summary: "My usage records", tags: ["records"] })
		.output(recordOverviewSchema),
	createReview: oc
		.route({
			method: "POST",
			path: "/records/reviews",
			summary: "Leave a review",
			tags: ["records"],
		})
		// 방문 기록(visits)에 없는 시설에는 후기를 남길 수 없습니다. 없는 시설도 같은 오류입니다.
		.errors({ NOT_VISITED: { status: 403, message: "Visit the facility before reviewing it" } })
		.input(reviewCreateInputSchema)
		.output(reviewSchema),
};
