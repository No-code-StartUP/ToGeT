import { oc } from "@orpc/contract";
import { z } from "zod";
import { publicRecordSchema } from "./feedback";
import { partySchema } from "./party";

export const chatMessageSchema = z.object({
	id: z.string(),
	roomId: z.string(),
	/** 내가 보냈으면 "me", 상대가 보냈으면 "partner". */
	sender: z.enum(["me", "partner"]),
	/** 글. 사진만 보낸 메시지는 빈 문자열입니다. */
	body: z.string(),
	/** 사진 주소(하루 동안 열리는 서명된 주소). 사진이 없으면 null. */
	imageUrl: z.string().nullable(),
	sentAt: z.iso.datetime(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

/**
 * 방의 손님(참여하려는 사람)과 모임의 관계. none: 문의만, pending: 참여 신청 중,
 * member: 참여 확정, rejected: 신청 거절됨.
 */
export const guestStatusSchema = z.enum(["none", "pending", "member", "rejected"]);
export type GuestStatus = z.infer<typeof guestStatusSchema>;

/** 모임 하나를 두고 참여하려는 사람(guest)과 모임장(host)이 나누는 1:1 대화방. */
export const chatRoomSchema = z.object({
	id: z.string(),
	/** 이 방에서 나는 모임장인지, 참여하려는 사람인지. */
	myRole: z.enum(["host", "guest"]),
	partnerName: z.string(),
	/** 상대 소개 한 줄. 예: "같이 배드민턴 쳐요 모임장" */
	partnerIntro: z.string(),
	party: partySchema,
	/** 방의 손님(참여하려는 사람) id. 모임장이 신청을 확정·거절할 때 씁니다. */
	guestId: z.string(),
	guestStatus: guestStatusSchema,
	/** 손님의 기록(출석, 받은 칭찬). 모임장에게만 주고, 손님 자신에게는 null. */
	guestRecord: publicRecordSchema.nullable(),
	/** 만날 곳. 모임장이거나 확정된 손님일 때만 있고, 그 외에는 null. */
	meetingPoint: z.string().nullable(),
	messages: z.array(chatMessageSchema),
});

export type ChatRoom = z.infer<typeof chatRoomSchema>;

/** 내 대화 목록의 한 줄. */
export const chatRoomSummarySchema = z.object({
	id: z.string(),
	myRole: z.enum(["host", "guest"]),
	partnerName: z.string(),
	party: z.object({ id: z.string(), title: z.string() }),
	lastMessage: z
		.object({ body: z.string(), sentAt: z.iso.datetime(), sender: z.enum(["me", "partner"]) })
		.nullable(),
	guestStatus: guestStatusSchema,
});

export type ChatRoomSummary = z.infer<typeof chatRoomSummarySchema>;

export const chatSendInputSchema = z.object({
	roomId: z.string(),
	body: z.string().trim().min(1, "메시지를 입력해주세요").max(1000, "1000자 이내로 입력해주세요"),
});

/** 보낼 수 있는 사진: 10MB 이하 JPG·PNG·WEBP·GIF. */
export const MAX_CHAT_IMAGE_BYTES = 10 * 1024 * 1024;
export const chatImageInputSchema = z.object({
	roomId: z.string(),
	file: z
		.file()
		.max(MAX_CHAT_IMAGE_BYTES, "10MB 이하 사진만 보낼 수 있어요")
		.mime(
			["image/jpeg", "image/png", "image/webp", "image/gif"],
			"사진(JPG, PNG, WEBP, GIF)만 보낼 수 있어요",
		),
});

/** 단체방 메시지. 여러 사람이 말하므로 보낸 사람 이름을 함께 줍니다. */
export const groupMessageSchema = z.object({
	id: z.string(),
	sender: z.enum(["me", "partner"]),
	senderName: z.string(),
	body: z.string(),
	sentAt: z.iso.datetime(),
});

export type GroupMessage = z.infer<typeof groupMessageSchema>;

/** 모임 단체방. 모임장과 확정된 참여자만 들어올 수 있습니다. */
export const groupRoomSchema = z.object({
	party: partySchema,
	/** 만날 곳. 단체방에 들어온 사람은 모두 확정된 사람이라 늘 보여줍니다(없으면 null). */
	meetingPoint: z.string().nullable(),
	members: z.array(z.object({ id: z.string(), nickname: z.string(), isHost: z.boolean() })),
	messages: z.array(groupMessageSchema),
});

export type GroupRoom = z.infer<typeof groupRoomSchema>;

/** 내 단체방 목록의 한 줄. */
export const groupRoomSummarySchema = z.object({
	party: z.object({ id: z.string(), title: z.string(), startsAt: z.iso.datetime() }),
	memberCount: z.number().int(),
	lastMessage: z
		.object({
			body: z.string(),
			sentAt: z.iso.datetime(),
			senderName: z.string(),
			mine: z.boolean(),
		})
		.nullable(),
});

export type GroupRoomSummary = z.infer<typeof groupRoomSummarySchema>;

const roomNotFound = { NOT_FOUND: { message: "Chat room not found" } };

export const chatContract = {
	/** 모임장과의 대화방을 엽니다. 없으면 새로 만듭니다. 내 모임에서는 열 수 없습니다. */
	open: oc
		.route({
			method: "POST",
			path: "/parties/{partyId}/chat",
			summary: "Open a chat room with the host",
			tags: ["chat"],
		})
		.errors({
			NOT_FOUND: { message: "Party not found" },
			OWN_PARTY: { status: 409, message: "This is your own party" },
		})
		.input(z.object({ partyId: z.string() }))
		.output(z.object({ roomId: z.string() })),
	/** 대화방 하나. 방에 속한 두 사람(모임장, 참여하려는 사람)만 볼 수 있습니다. */
	room: oc
		.route({ method: "GET", path: "/chats/{roomId}", summary: "A chat room", tags: ["chat"] })
		.errors(roomNotFound)
		.input(z.object({ roomId: z.string() }))
		.output(chatRoomSchema),
	/** 내 대화 목록. 최근에 이야기한 순서. `partyId`를 주면 그 모임의 대화만. */
	rooms: oc
		.route({ method: "GET", path: "/chats", summary: "My chat rooms", tags: ["chat"] })
		.input(z.object({ partyId: z.string().optional() }))
		.output(z.array(chatRoomSummarySchema)),
	send: oc
		.route({ method: "POST", path: "/chat/messages", summary: "Send a message", tags: ["chat"] })
		.errors(roomNotFound)
		.input(chatSendInputSchema)
		.output(chatMessageSchema),
	sendImage: oc
		.route({ method: "POST", path: "/chat/images", summary: "Send a photo", tags: ["chat"] })
		.errors(roomNotFound)
		.input(chatImageInputSchema)
		.output(chatMessageSchema),
	/** 모임 단체방. 모임장과 확정된 참여자가 아니면 NOT_FOUND. */
	group: oc
		.route({
			method: "GET",
			path: "/parties/{partyId}/group",
			summary: "A party's group chat",
			tags: ["chat"],
		})
		.errors(roomNotFound)
		.input(z.object({ partyId: z.string() }))
		.output(groupRoomSchema),
	/** 내가 들어가 있는 단체방(내가 연 모임, 확정된 모임). 끝난 지 7일이 지난 모임은 빠집니다. */
	groups: oc
		.route({ method: "GET", path: "/groups", summary: "My group chats", tags: ["chat"] })
		.output(z.array(groupRoomSummarySchema)),
	sendGroup: oc
		.route({
			method: "POST",
			path: "/parties/{partyId}/group/messages",
			summary: "Send a message to a group chat",
			tags: ["chat"],
		})
		.errors(roomNotFound)
		.input(z.object({ partyId: z.string(), body: chatSendInputSchema.shape.body }))
		.output(groupMessageSchema),
};
