import { oc } from "@orpc/contract";
import { z } from "zod";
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

/** 함께 정한 약속. */
export const appointmentSchema = z.object({
	at: z.iso.datetime({ message: "약속 시간을 골라주세요" }),
	spot: z.string().trim().min(1, "만날 곳을 적어주세요").max(40, "40자 이내로 적어주세요"),
});

/** 모임 하나를 두고 참여하려는 사람(guest)과 모임장(host)이 나누는 1:1 대화방. */
export const chatRoomSchema = z.object({
	id: z.string(),
	/** 이 방에서 나는 모임장인지, 참여하려는 사람인지. */
	myRole: z.enum(["host", "guest"]),
	partnerName: z.string(),
	/** 상대 소개 한 줄. 예: "같이 배드민턴 쳐요 모임장" */
	partnerIntro: z.string(),
	party: partySchema,
	/** 함께 정한 약속. 아직 없으면 null. */
	appointment: appointmentSchema.nullable(),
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
	appointment: appointmentSchema.nullable(),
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

export const appointmentInputSchema = appointmentSchema.extend({ roomId: z.string() });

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
	/** 약속 정하기(모임장만). 정하면 대화방에 안내 메시지가 함께 올라갑니다. */
	setAppointment: oc
		.route({
			method: "PUT",
			path: "/chats/{roomId}/appointment",
			summary: "Set the appointment",
			tags: ["chat"],
		})
		.errors({ ...roomNotFound, NOT_HOST: { status: 403, message: "Only the host can set it" } })
		.input(appointmentInputSchema)
		.output(chatRoomSchema),
};
