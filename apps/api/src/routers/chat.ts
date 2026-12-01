import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { type Db, schema } from "../db";
import { authed } from "../orpc";
import { selectParties } from "./party";

const { chatMessages, chatRooms, parties, profiles } = schema;
const guests = alias(profiles, "guests");

type Role = "host" | "guest";

/** 대화방과 나의 역할. 방에 속하지 않으면 null(방이 없는 것처럼 다룸). */
async function loadRoom(db: Db, roomId: string, userId: string) {
	const [row] = await db
		.select({
			id: chatRooms.id,
			partyId: chatRooms.partyId,
			guestId: chatRooms.guestId,
			guestName: guests.nickname,
			appointmentAt: chatRooms.appointmentAt,
			appointmentSpot: chatRooms.appointmentSpot,
		})
		.from(chatRooms)
		.innerJoin(guests, eq(chatRooms.guestId, guests.id))
		.where(eq(chatRooms.id, roomId));
	if (!row) return null;
	const [party] = await selectParties(db).where(eq(parties.id, row.partyId));
	if (!party) return null;
	const myRole: Role | null =
		party.hostId === userId ? "host" : row.guestId === userId ? "guest" : null;
	if (!myRole) return null;
	return { ...row, party, myRole };
}

async function roomView(
	db: Db,
	room: NonNullable<Awaited<ReturnType<typeof loadRoom>>>,
	userId: string,
) {
	const messages = await db
		.select()
		.from(chatMessages)
		.where(eq(chatMessages.roomId, room.id))
		.orderBy(asc(chatMessages.sentAt));
	return {
		id: room.id,
		myRole: room.myRole,
		partnerName: room.myRole === "host" ? room.guestName : room.party.hostName,
		partnerIntro:
			room.myRole === "host"
				? `${room.party.title}에 관심 있는 이웃`
				: `${room.party.title} 모임장`,
		party: room.party,
		appointment:
			room.appointmentAt && room.appointmentSpot
				? { at: room.appointmentAt, spot: room.appointmentSpot }
				: null,
		messages: messages.map(({ senderId, ...message }) => ({
			...message,
			sender: senderId === userId ? ("me" as const) : ("partner" as const),
		})),
	};
}

/** "12월 3일 (수) 오후 7:00" — 한국 시간으로. */
const kstFormat = new Intl.DateTimeFormat("ko-KR", {
	timeZone: "Asia/Seoul",
	month: "long",
	day: "numeric",
	weekday: "short",
	hour: "numeric",
	minute: "2-digit",
});

export const chatRouter = {
	open: authed.chat.open.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const [party] = await db
			.select({ id: parties.id, hostId: parties.hostId })
			.from(parties)
			.where(eq(parties.id, input.partyId));
		if (!party) throw errors.NOT_FOUND();
		if (party.hostId === userId) throw errors.OWN_PARTY();

		const key = and(eq(chatRooms.partyId, party.id), eq(chatRooms.guestId, userId));
		await db.insert(chatRooms).values({ partyId: party.id, guestId: userId }).onConflictDoNothing();
		const [room] = await db.select({ id: chatRooms.id }).from(chatRooms).where(key);
		if (!room) throw new Error("Chat room was not created");
		return { roomId: room.id };
	}),

	room: authed.chat.room.handler(async ({ context, input, errors }) => {
		const room = await loadRoom(context.db, input.roomId, context.userId);
		if (!room) throw errors.NOT_FOUND();
		return roomView(context.db, room, context.userId);
	}),

	rooms: authed.chat.rooms.handler(async ({ context, input }) => {
		const { db, userId } = context;
		const rows = await db
			.select({
				id: chatRooms.id,
				guestId: chatRooms.guestId,
				guestName: guests.nickname,
				hostId: parties.hostId,
				hostName: profiles.nickname,
				partyId: parties.id,
				partyTitle: parties.title,
				appointmentAt: chatRooms.appointmentAt,
				appointmentSpot: chatRooms.appointmentSpot,
				createdAt: chatRooms.createdAt,
			})
			.from(chatRooms)
			.innerJoin(parties, eq(chatRooms.partyId, parties.id))
			.innerJoin(profiles, eq(parties.hostId, profiles.id))
			.innerJoin(guests, eq(chatRooms.guestId, guests.id))
			.where(
				and(
					or(eq(chatRooms.guestId, userId), eq(parties.hostId, userId)),
					input.partyId ? eq(parties.id, input.partyId) : undefined,
				),
			);
		if (rows.length === 0) return [];

		const lasts = await db
			.selectDistinctOn([chatMessages.roomId], {
				roomId: chatMessages.roomId,
				body: chatMessages.body,
				sentAt: chatMessages.sentAt,
				senderId: chatMessages.senderId,
			})
			.from(chatMessages)
			.where(
				inArray(
					chatMessages.roomId,
					rows.map((r) => r.id),
				),
			)
			.orderBy(chatMessages.roomId, desc(chatMessages.sentAt));
		const lastByRoom = new Map(lasts.map((m) => [m.roomId, m]));

		return (
			rows
				.map((r) => {
					const myRole: Role = r.hostId === userId ? "host" : "guest";
					const last = lastByRoom.get(r.id);
					return {
						id: r.id,
						myRole,
						partnerName: myRole === "host" ? r.guestName : r.hostName,
						party: { id: r.partyId, title: r.partyTitle },
						lastMessage: last
							? {
									body: last.body,
									sentAt: last.sentAt,
									sender: last.senderId === userId ? ("me" as const) : ("partner" as const),
								}
							: null,
						appointment:
							r.appointmentAt && r.appointmentSpot
								? { at: r.appointmentAt, spot: r.appointmentSpot }
								: null,
						activeAt: last?.sentAt ?? r.createdAt,
					};
				})
				// 상대가 방만 열고 아무 말도 안 했으면 모임장 목록에는 보이지 않습니다.
				.filter((room) => room.myRole === "guest" || room.lastMessage)
				.sort((a, b) => b.activeAt.localeCompare(a.activeAt))
				.map(({ activeAt: _, ...room }) => room)
		);
	}),

	send: authed.chat.send.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const room = await loadRoom(db, input.roomId, userId);
		if (!room) throw errors.NOT_FOUND();
		const [message] = await db
			.insert(chatMessages)
			.values({ roomId: room.id, senderId: userId, body: input.body })
			.returning();
		if (!message) throw new Error("Insert returned no row");
		const { senderId: _, ...rest } = message;
		return { ...rest, sender: "me" as const };
	}),

	setAppointment: authed.chat.setAppointment.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const room = await loadRoom(db, input.roomId, userId);
		if (!room) throw errors.NOT_FOUND();
		if (room.myRole !== "host") throw errors.NOT_HOST();
		await db.transaction(async (tx) => {
			await tx
				.update(chatRooms)
				.set({ appointmentAt: input.at, appointmentSpot: input.spot })
				.where(eq(chatRooms.id, room.id));
			await tx.insert(chatMessages).values({
				roomId: room.id,
				senderId: userId,
				body: `약속을 정했어요 · ${kstFormat.format(new Date(input.at))} · ${input.spot}`,
			});
		});
		const updated = await loadRoom(db, room.id, userId);
		if (!updated) throw errors.NOT_FOUND();
		return roomView(db, updated, userId);
	}),
};
