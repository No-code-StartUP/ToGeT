import { and, asc, desc, eq, exists, gt, inArray, or, sql } from "drizzle-orm";
import type { Db } from "./db";
import { schema } from "./db";

const { parties, partyMembers, partyMessages, profiles } = schema;

/** 끝난 뒤에도 이 기간 동안은 단체방 목록에 남습니다(후기·사진 나누기). */
const GROUP_KEEP_DAYS = 7;

/** 모임장이거나 확정된 참여자인지. 단체방에 들어올 수 있는 사람입니다. */
export async function isGroupParticipant(db: Db, partyId: string, userId: string) {
	const [row] = await db
		.select({ id: parties.id })
		.from(parties)
		.where(
			and(
				eq(parties.id, partyId),
				or(
					eq(parties.hostId, userId),
					exists(
						db
							.select({ one: sql`1` })
							.from(partyMembers)
							.where(and(eq(partyMembers.partyId, partyId), eq(partyMembers.userId, userId))),
					),
				),
			),
		);
	return Boolean(row);
}

type MessageRow = {
	id: string;
	senderId: string;
	senderName: string;
	body: string;
	sentAt: string;
};

export function toGroupMessage({ senderId, ...message }: MessageRow, userId: string) {
	return { ...message, sender: senderId === userId ? ("me" as const) : ("partner" as const) };
}

/** 단체방의 확정된 참여자(들어온 순서)와 메시지(보낸 순서). */
export async function groupMembersAndMessages(db: Db, partyId: string) {
	return Promise.all([
		db
			.select({ id: profiles.id, nickname: profiles.nickname })
			.from(partyMembers)
			.innerJoin(profiles, eq(partyMembers.userId, profiles.id))
			.where(eq(partyMembers.partyId, partyId))
			.orderBy(asc(partyMembers.joinedAt)),
		db
			.select({
				id: partyMessages.id,
				senderId: partyMessages.senderId,
				senderName: profiles.nickname,
				body: partyMessages.body,
				sentAt: partyMessages.sentAt,
			})
			.from(partyMessages)
			.innerJoin(profiles, eq(partyMessages.senderId, profiles.id))
			.where(eq(partyMessages.partyId, partyId))
			.orderBy(asc(partyMessages.sentAt)),
	]);
}

/** 내 단체방 목록: 내가 연 모임이나 확정된 모임 중 두 명 이상이고, 끝난 지 7일이 안 된 것. */
export async function myGroups(db: Db, userId: string) {
	const rows = await db
		.select({
			id: parties.id,
			title: parties.title,
			startsAt: parties.startsAt,
			memberCount: parties.memberCount,
		})
		.from(parties)
		.where(
			and(
				gt(parties.memberCount, 1),
				gt(parties.endsAt, sql`now() - make_interval(days => ${GROUP_KEEP_DAYS})`),
				or(
					eq(parties.hostId, userId),
					exists(
						db
							.select({ one: sql`1` })
							.from(partyMembers)
							.where(and(eq(partyMembers.partyId, parties.id), eq(partyMembers.userId, userId))),
					),
				),
			),
		);
	if (rows.length === 0) return [];

	const lasts = await db
		.selectDistinctOn([partyMessages.partyId], {
			partyId: partyMessages.partyId,
			body: partyMessages.body,
			sentAt: partyMessages.sentAt,
			senderId: partyMessages.senderId,
			senderName: profiles.nickname,
		})
		.from(partyMessages)
		.innerJoin(profiles, eq(partyMessages.senderId, profiles.id))
		.where(
			inArray(
				partyMessages.partyId,
				rows.map((r) => r.id),
			),
		)
		.orderBy(partyMessages.partyId, desc(partyMessages.sentAt));
	const lastByParty = new Map(lasts.map((m) => [m.partyId, m]));

	return rows
		.map((r) => {
			const last = lastByParty.get(r.id);
			return {
				party: { id: r.id, title: r.title, startsAt: r.startsAt },
				memberCount: r.memberCount,
				lastMessage: last
					? {
							body: last.body,
							sentAt: last.sentAt,
							senderName: last.senderName,
							mine: last.senderId === userId,
						}
					: null,
				activeAt: last?.sentAt ?? r.startsAt,
			};
		})
		.sort((a, b) => b.activeAt.localeCompare(a.activeAt))
		.map(({ activeAt: _, ...group }) => group);
}
