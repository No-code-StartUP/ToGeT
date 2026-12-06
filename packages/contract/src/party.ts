import { oc } from "@orpc/contract";
import { z } from "zod";
import { facilitySchema } from "./facility";
import { attendanceSchema } from "./feedback";
import { imageFileSchema } from "./image";
import { partyCategorySchema } from "./party-category";

export {
	type PartyCategory,
	partyCategorySchema,
	type Sport,
	sportSchema,
} from "./party-category";

/** 참여 방식. instant: 자리가 있으면 바로 참여, approval: 신청하면 모임장이 확정. */
export const joinModeSchema = z.enum(["instant", "approval"]);
export type JoinMode = z.infer<typeof joinModeSchema>;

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
	joinMode: joinModeSchema,
	createdAt: z.iso.datetime(),
});

export type Party = z.infer<typeof partySchema>;

/** 홈 목록의 모임 하나. 내 장소에서 모임 시설까지의 거리를 함께 줍니다. */
export const partyListItemSchema = partySchema.extend({
	/** "도보 6분" 또는 "3.2km". 시설이 없는 모임은 null. */
	access: z.string().nullable(),
});

export type PartyListItem = z.infer<typeof partyListItemSchema>;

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
		joinMode: joinModeSchema.default("approval"),
		/** 시설 안에서 만날 곳. 모임장과 확정된 참여자에게만 보입니다. */
		meetingPoint: z.string().trim().max(40, "40자 이내로 적어주세요").default(""),
	})
	// 이미 시작한 시간으로는 열 수 없습니다(끝난 모임이 바로 방문 기록이 되지 않게).
	.refine((input) => Date.parse(input.startsAt) > Date.now(), {
		message: "지금보다 뒤의 시간을 골라주세요",
		path: ["startsAt"],
	})
	.refine((input) => input.endsAt > input.startsAt, {
		message: "끝나는 시간이 시작 시간보다 늦어야 해요",
		path: ["endsAt"],
	});

export type PartyCreateInput = z.infer<typeof partyCreateInputSchema>;

/** 기록 탭의 "내 모임" 하나. host: 내가 연 모임, member: 참여 확정, pending: 확정을 기다리는 중. */
export const myPartySchema = partySchema.extend({
	myRole: z.enum(["host", "member", "pending"]),
});
export type MyParty = z.infer<typeof myPartySchema>;

/** 모임 인증샷. `url`은 하루 동안 열리는 서명된 주소입니다. */
export const partyPhotoSchema = z.object({ id: z.string(), url: z.string() });

/** 한 모임에 올릴 수 있는 인증샷 수. */
export const MAX_PARTY_PHOTOS = 10;

/** 모임 상세: 참여자, 장소(공공시설) 정보, 나와의 관계. */
export const partyDetailSchema = z.object({
	party: partySchema,
	facility: facilitySchema.nullable(),
	/** 모임장이 맨 앞. */
	members: z.array(
		z.object({
			id: z.string(),
			nickname: z.string(),
			isHost: z.boolean(),
			attendance: attendanceSchema,
		}),
	),
	/**
	 * host: 내가 연 모임, member: 참여 중, pending: 신청하고 확정을 기다리는 중,
	 * rejected: 모임장이 신청을 거절함, none: 아직 참여 안 함
	 */
	myRole: z.enum(["host", "member", "pending", "rejected", "none"]),
	isFull: z.boolean(),
	/** 만날 곳. 모임장과 참여자에게만 주고, 그 외에는 null입니다. */
	meetingPoint: z.string().nullable(),
	/** 만날 곳이 정해져 있지만 아직 볼 수 없으면 true. */
	meetingPointLocked: z.boolean(),
	/**
	 * 이 모임장이 전에 연, 이미 끝난 모임. `count`는 전체 횟수, `recent`는 최근 것부터 5개이고
	 * `round`는 그 모임이 몇 번째(1부터)였는지입니다.
	 */
	hostHistory: z.object({
		count: z.number().int().min(0),
		recent: z.array(
			z.object({
				id: z.string(),
				round: z.number().int().min(1),
				title: z.string(),
				place: z.string(),
				startsAt: z.iso.datetime(),
				memberCount: z.number().int(),
				/** 그 모임의 첫 인증샷. 없으면 null. */
				photoUrl: z.string().nullable(),
			}),
		),
	}),
	/** 이 모임의 인증샷(올린 순서). */
	photos: z.array(partyPhotoSchema),
	/** 지금 내가 인증샷을 올릴 수 있는지: 모임이 시작했고, 모임장이거나 확정된 참여자이고, 자리가 남음. */
	canAddPhoto: z.boolean(),
});

export type PartyDetail = z.infer<typeof partyDetailSchema>;

/** 모임 목록 정렬. latest: 새로 올라온 순, nearby: 내 장소에서 가까운 순, soonest: 다가오는 일정 순(지난 모임은 뒤). */
export const partySortSchema = z.enum(["latest", "nearby", "soonest"]);
export type PartySort = z.infer<typeof partySortSchema>;

const partyIdInput = z.object({ id: z.string() });

/** 참여하기(바로 참여) 또는 참여 신청(승인제). 신청할 때 모임장에게 남기는 한마디는 선택입니다. */
export const partyJoinInputSchema = partyIdInput.extend({
	message: z.string().trim().max(200, "200자 이내로 적어주세요").default(""),
});

/** 모임장이 신청 하나를 확정하거나 거절합니다. */
const partyRequestInput = partyIdInput.extend({ userId: z.string() });
const hostOnlyErrors = {
	NOT_FOUND: { message: "Party or request not found" },
	NOT_HOST: { status: 403, message: "Only the host can do this" },
} as const;

export const partyContract = {
	list: oc
		.route({ method: "GET", path: "/parties", summary: "List parties", tags: ["parties"] })
		.input(
			z.object({
				category: partyCategorySchema.optional(),
				sort: partySortSchema.default("latest"),
			}),
		)
		.output(z.array(partyListItemSchema)),
	/**
	 * 내가 열었거나 참여·신청한 모임. 아직 끝나지 않은 모임을 다가오는 순서로 먼저 주고,
	 * 끝난 모임은 최근 것부터 10개까지 뒤에 붙입니다.
	 */
	mine: oc
		.route({ method: "GET", path: "/me/parties", summary: "My parties", tags: ["parties"] })
		.output(z.array(myPartySchema)),
	create: oc
		.route({ method: "POST", path: "/parties", summary: "Create a party", tags: ["parties"] })
		.errors({ NOT_FOUND: { message: "Facility not found" } })
		.input(partyCreateInputSchema)
		.output(partySchema),
	get: oc
		.route({ method: "GET", path: "/parties/{id}", summary: "Party detail", tags: ["parties"] })
		.errors({ NOT_FOUND: { message: "Party not found" } })
		.input(partyIdInput)
		.output(partyDetailSchema),
	/**
	 * 바로 참여 모임은 참여하고, 승인제 모임은 신청합니다(모임장과 대화방이 열리고 한마디가
	 * 첫 메시지로 갑니다). 이미 참여 중이거나 신청 중이면 그대로 성공합니다.
	 */
	join: oc
		.route({
			method: "POST",
			path: "/parties/{id}/members",
			summary: "Join or request to join a party",
			tags: ["parties"],
		})
		.errors({
			NOT_FOUND: { message: "Party not found" },
			FULL: { status: 409, message: "The party is full" },
			OWN_PARTY: { status: 409, message: "This is your own party" },
			REJECTED: { status: 409, message: "The host declined the request" },
		})
		.input(partyJoinInputSchema)
		.output(partyDetailSchema),
	/** 참여 신청 확정(모임장만). 정원이 차 있으면 FULL. */
	approve: oc
		.route({
			method: "POST",
			path: "/parties/{id}/requests/{userId}/approve",
			summary: "Approve a join request",
			tags: ["parties"],
		})
		.errors({ ...hostOnlyErrors, FULL: { status: 409, message: "The party is full" } })
		.input(partyRequestInput)
		.output(partyDetailSchema),
	/** 참여 신청 거절(모임장만). */
	reject: oc
		.route({
			method: "POST",
			path: "/parties/{id}/requests/{userId}/reject",
			summary: "Decline a join request",
			tags: ["parties"],
		})
		.errors(hostOnlyErrors)
		.input(partyRequestInput)
		.output(partyDetailSchema),
	/** 인증샷 올리기. 모임이 시작한 뒤 모임장과 확정된 참여자만, 모임마다 10장까지. */
	addPhoto: oc
		.route({
			method: "POST",
			path: "/parties/{id}/photos",
			summary: "Add a photo of the party",
			tags: ["parties"],
		})
		.errors({
			NOT_FOUND: { message: "Party not found" },
			NOT_ALLOWED: {
				status: 403,
				message: "Only the host and members can add photos once the party has started",
			},
			TOO_MANY: { status: 409, message: "The party already has enough photos" },
		})
		.input(partyIdInput.extend({ file: imageFileSchema }))
		.output(partyDetailSchema),
	/** 참여 취소. 신청 중이면 신청을 거둡니다. 참여 중이 아니면 그대로 성공합니다. */
	leave: oc
		.route({
			method: "DELETE",
			path: "/parties/{id}/members",
			summary: "Leave a party",
			tags: ["parties"],
		})
		.errors({
			NOT_FOUND: { message: "Party not found" },
			OWN_PARTY: { status: 409, message: "The host cannot leave" },
		})
		.input(partyIdInput)
		.output(partyDetailSchema),
};
