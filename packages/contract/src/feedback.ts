import { oc } from "@orpc/contract";
import { z } from "zod";

/** 모임이 끝난 뒤 함께한 사람에게 주는 칭찬. 이름은 웹(`praiseLabels`)에 있습니다. */
export const praiseSchema = z.enum([
	"on_time",
	"kind",
	"beginner_friendly",
	"prepared",
	"good_vibes",
]);
export type Praise = z.infer<typeof praiseSchema>;

/** 아쉬운 점. 누구에게도 보여주지 않고 운영 확인용으로만 남깁니다. */
export const concernSchema = z.enum(["late", "rude", "unresponsive"]);
export type Concern = z.infer<typeof concernSchema>;

/** 출석: 함께한(다른 사람이 확정된) 끝난 모임 중 나온 횟수 / 전체. 결석은 노쇼가 확정된 경우. */
export const attendanceSchema = z.object({
	attended: z.number().int().min(0),
	total: z.number().int().min(0),
});
export type Attendance = z.infer<typeof attendanceSchema>;

/** 받은 칭찬과 횟수. 많은 순서. */
export const praiseCountSchema = z.object({ praise: praiseSchema, count: z.number().int().min(1) });

/** 다른 사람에게 보여주는 한 사람의 기록(모임장이 신청을 볼 때, 참여자 목록). */
export const publicRecordSchema = z.object({
	attendance: attendanceSchema,
	/** 출석한 모임이 열린 시설 수. */
	facilityCount: z.number().int().min(0),
	praises: z.array(praiseCountSchema),
});
export type PublicRecord = z.infer<typeof publicRecordSchema>;

/** 평가를 기다리는 끝난 모임 하나와 함께한 사람들(나 빼고). */
export const feedbackTargetSchema = z.object({
	party: z.object({
		id: z.string(),
		title: z.string(),
		place: z.string(),
		startsAt: z.iso.datetime(),
	}),
	people: z.array(z.object({ id: z.string(), nickname: z.string(), isHost: z.boolean() })),
});
export type FeedbackTarget = z.infer<typeof feedbackTargetSchema>;

export const feedbackEntrySchema = z.object({
	userId: z.string(),
	/** 안 왔어요. 모임장 1명 또는 참여자 2명이 표시하면 결석이 됩니다. */
	noShow: z.boolean().default(false),
	praises: z.array(praiseSchema).max(praiseSchema.options.length).default([]),
	concerns: z.array(concernSchema).max(concernSchema.options.length).default([]),
});

export const feedbackSubmitInputSchema = z.object({
	partyId: z.string(),
	entries: z.array(feedbackEntrySchema).min(1),
});

/** 평가를 남길 수 있는 기간(모임이 끝난 뒤). */
export const FEEDBACK_DAYS = 7;

export const feedbackContract = {
	/** 내가 함께한 끝난 모임 중 아직 평가하지 않은 것(끝난 지 7일 안). 최근 것부터. */
	pending: oc
		.route({
			method: "GET",
			path: "/feedback",
			summary: "Parties waiting for my feedback",
			tags: ["feedback"],
		})
		.output(z.array(feedbackTargetSchema)),
	/** 함께한 사람들에게 칭찬·아쉬움·노쇼를 남깁니다. 같은 사람에게 다시 보내면 덮어씁니다. */
	submit: oc
		.route({
			method: "POST",
			path: "/parties/{partyId}/feedback",
			summary: "Leave feedback",
			tags: ["feedback"],
		})
		.errors({
			NOT_FOUND: { message: "No finished party you took part in (or the window has closed)" },
			NOT_PARTICIPANT: { status: 400, message: "Everyone must have taken part in the party" },
		})
		.input(feedbackSubmitInputSchema)
		.output(z.object({ submitted: z.number().int() })),
};
