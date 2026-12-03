import { oc } from "@orpc/contract";
import { z } from "zod";
import { attendanceSchema, praiseCountSchema } from "./feedback";

/** 내가 다녀온 시설 한 번. */
export const visitSchema = z.object({
	id: z.string(),
	facilityId: z.string(),
	facilityName: z.string(),
	/** 시설 건물 사진. 없으면 null. */
	facilityPhotoUrl: z.string().nullable(),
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
	/** 아직 후기를 남기지 않은 가장 최근 방문. 모두 남겼으면 null. 후기는 방문 한 번에 하나. */
	reviewTarget: z
		.object({ visitId: z.string(), facilityId: z.string(), facilityName: z.string() })
		.nullable(),
	visits: z.array(visitSchema),
});

export type RecordOverview = z.infer<typeof recordOverviewSchema>;

/** 후기는 시설이 아니라 내 방문 한 번에 남깁니다(시설은 방문에서 정해짐). */
export const reviewCreateInputSchema = reviewSchema
	.pick({ rating: true, body: true })
	.extend({ visitId: z.string() });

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
		// 내 방문 기록이 아니면 NOT_VISITED, 그 방문에 이미 후기가 있으면 ALREADY_REVIEWED.
		.errors({
			NOT_VISITED: { status: 403, message: "Visit the facility before reviewing it" },
			ALREADY_REVIEWED: { status: 409, message: "This visit already has a review" },
		})
		.input(reviewCreateInputSchema)
		.output(reviewSchema),
};
