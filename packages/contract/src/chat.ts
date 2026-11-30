import { oc } from "@orpc/contract";
import { z } from "zod";
import { partySchema } from "./party";

export const chatMessageSchema = z.object({
	id: z.string(),
	roomId: z.string(),
	/** 내가 보냈으면 "me", 상대가 보냈으면 "partner". */
	sender: z.enum(["me", "partner"]),
	body: z.string().trim().min(1, "메시지를 입력해주세요").max(1000, "1000자 이내로 입력해주세요"),
	sentAt: z.iso.datetime(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

/** 모임 하나를 두고 참여하려는 사람과 모임장이 나누는 1:1 대화방. */
export const chatRoomSchema = z.object({
	id: z.string(),
	partnerName: z.string(),
	/** 상대 소개 한 줄. 예: "함께 배드민턴을 치는 이웃" */
	partnerIntro: z.string(),
	party: partySchema,
	/** 함께 정한 약속. 아직 없으면 null. */
	appointment: z.object({ at: z.iso.datetime(), spot: z.string() }).nullable(),
	messages: z.array(chatMessageSchema),
});

export type ChatRoom = z.infer<typeof chatRoomSchema>;

export const chatSendInputSchema = chatMessageSchema.pick({ roomId: true, body: true });

export const chatContract = {
	/** 모임장과의 대화방을 엽니다. 없으면 새로 만듭니다. 내 모임에서는 열 수 없습니다. */
	room: oc
		.route({
			method: "GET",
			path: "/parties/{partyId}/chat",
			summary: "Open a chat room",
			tags: ["chat"],
		})
		.errors({
			NOT_FOUND: { message: "Party not found" },
			OWN_PARTY: { status: 409, message: "This is your own party" },
		})
		.input(z.object({ partyId: z.string() }))
		.output(chatRoomSchema),
	send: oc
		.route({ method: "POST", path: "/chat/messages", summary: "Send a message", tags: ["chat"] })
		.errors({ NOT_FOUND: { message: "Chat room not found" } })
		.input(chatSendInputSchema)
		.output(chatMessageSchema),
};
