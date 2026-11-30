import { asc, eq } from "drizzle-orm";
import { schema } from "../db";
import { os } from "../orpc";

const { chatMessages, chatRooms, parties } = schema;

export const chatRouter = {
	room: os.chat.room.handler(async ({ context, input, errors }) => {
		const party = await context.db.query.parties.findFirst({
			where: eq(parties.id, input.partyId),
		});
		if (!party) throw errors.NOT_FOUND();

		let room = await context.db.query.chatRooms.findFirst({
			where: eq(chatRooms.partyId, party.id),
		});
		if (!room) {
			[room] = await context.db
				.insert(chatRooms)
				.values({
					partyId: party.id,
					partnerName: party.hostName,
					partnerIntro: `${party.title} 모임장`,
				})
				.onConflictDoNothing()
				.returning();
			room ??= await context.db.query.chatRooms.findFirst({
				where: eq(chatRooms.partyId, party.id),
			});
			if (!room) throw new Error("Chat room was not created");
		}

		const messages = await context.db
			.select()
			.from(chatMessages)
			.where(eq(chatMessages.roomId, room.id))
			.orderBy(asc(chatMessages.sentAt));

		return {
			id: room.id,
			partnerName: room.partnerName,
			partnerIntro: room.partnerIntro,
			party,
			appointment:
				room.appointmentAt && room.appointmentSpot
					? { at: room.appointmentAt, spot: room.appointmentSpot }
					: null,
			messages,
		};
	}),

	send: os.chat.send.handler(async ({ context, input, errors }) => {
		const room = await context.db.query.chatRooms.findFirst({
			where: eq(chatRooms.id, input.roomId),
		});
		if (!room) throw errors.NOT_FOUND();

		const [message] = await context.db
			.insert(chatMessages)
			.values({ roomId: room.id, sender: "me", body: input.body })
			.returning();
		if (!message) throw new Error("Insert returned no row");
		return message;
	}),
};
