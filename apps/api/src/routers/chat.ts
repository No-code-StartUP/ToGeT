import { and, asc, eq } from "drizzle-orm";
import { schema } from "../db";
import { authed } from "../orpc";
import { selectParties } from "./party";

const { chatMessages, chatRooms, parties } = schema;

export const chatRouter = {
	room: authed.chat.room.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const [party] = await selectParties(db).where(eq(parties.id, input.partyId));
		if (!party) throw errors.NOT_FOUND();
		if (party.hostId === userId) throw errors.OWN_PARTY();

		const roomKey = and(eq(chatRooms.partyId, party.id), eq(chatRooms.guestId, userId));
		let room = await db.query.chatRooms.findFirst({ where: roomKey });
		if (!room) {
			[room] = await db
				.insert(chatRooms)
				.values({ partyId: party.id, guestId: userId })
				.onConflictDoNothing()
				.returning();
			room ??= await db.query.chatRooms.findFirst({ where: roomKey });
			if (!room) throw new Error("Chat room was not created");
		}

		const messages = await db
			.select()
			.from(chatMessages)
			.where(eq(chatMessages.roomId, room.id))
			.orderBy(asc(chatMessages.sentAt));

		return {
			id: room.id,
			partnerName: party.hostName,
			partnerIntro: `${party.title} 모임장`,
			party,
			appointment:
				room.appointmentAt && room.appointmentSpot
					? { at: room.appointmentAt, spot: room.appointmentSpot }
					: null,
			messages: messages.map(({ senderId, ...message }) => ({
				...message,
				sender: senderId === userId ? ("me" as const) : ("partner" as const),
			})),
		};
	}),

	send: authed.chat.send.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const [room] = await db
			.select({ id: chatRooms.id, guestId: chatRooms.guestId, hostId: parties.hostId })
			.from(chatRooms)
			.innerJoin(parties, eq(chatRooms.partyId, parties.id))
			.where(eq(chatRooms.id, input.roomId));
		// 대화방에 속하지 않은 사람에게는 방이 없는 것처럼 보입니다.
		if (!room || (room.guestId !== userId && room.hostId !== userId)) throw errors.NOT_FOUND();

		const [message] = await db
			.insert(chatMessages)
			.values({ roomId: room.id, senderId: userId, body: input.body })
			.returning();
		if (!message) throw new Error("Insert returned no row");
		const { senderId: _, ...rest } = message;
		return { ...rest, sender: "me" as const };
	}),
};
