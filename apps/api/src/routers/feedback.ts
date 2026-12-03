import { FEEDBACK_DAYS } from "@app/contract";
import { and, desc, eq, gt, gte, inArray, lt, or, sql } from "drizzle-orm";
import { noShowPartyIds } from "../attendance";
import { type Db, schema } from "../db";
import { authed } from "../orpc";

const { parties, partyFeedback, partyMembers, profiles, visits } = schema;

/** 평가할 수 있는 모임: 끝났고, 끝난 지 7일 안이고, 모임장 말고도 확정된 사람이 있던 모임. */
const feedbackOpen = and(
	lt(parties.endsAt, sql`now()`),
	gt(parties.endsAt, sql`now() - make_interval(days => ${FEEDBACK_DAYS})`),
	gte(parties.memberCount, 2),
);

/** 모임에 함께한 사람들(모임장 먼저). */
async function participants(db: Db, partyIds: string[]) {
	if (partyIds.length === 0) return [];
	const [hosts, members] = await Promise.all([
		db
			.select({ partyId: parties.id, id: profiles.id, nickname: profiles.nickname })
			.from(parties)
			.innerJoin(profiles, eq(parties.hostId, profiles.id))
			.where(inArray(parties.id, partyIds)),
		db
			.select({ partyId: partyMembers.partyId, id: profiles.id, nickname: profiles.nickname })
			.from(partyMembers)
			.innerJoin(profiles, eq(partyMembers.userId, profiles.id))
			.where(inArray(partyMembers.partyId, partyIds)),
	]);
	return [
		...hosts.map((p) => ({ ...p, isHost: true })),
		...members.map((p) => ({ ...p, isHost: false })),
	];
}

/** 내가 함께한(모임장이거나 참여자였던) 모임 조건. */
const tookPart = (userId: string) =>
	or(
		eq(parties.hostId, userId),
		sql`exists (select 1 from ${partyMembers} where ${partyMembers.partyId} = ${parties.id} and ${partyMembers.userId} = ${userId})`,
	);

export const feedbackRouter = {
	pending: authed.feedback.pending.handler(async ({ context }) => {
		const { db, userId } = context;
		const open = await db
			.select({
				id: parties.id,
				title: parties.title,
				place: parties.place,
				startsAt: parties.startsAt,
			})
			.from(parties)
			.where(
				and(
					feedbackOpen,
					tookPart(userId),
					sql`not exists (select 1 from ${partyFeedback} where ${partyFeedback.partyId} = ${parties.id} and ${partyFeedback.fromUserId} = ${userId})`,
				),
			)
			.orderBy(desc(parties.endsAt));
		const people = await participants(
			db,
			open.map((p) => p.id),
		);
		return open.map((party) => ({
			party,
			people: people
				.filter((p) => p.partyId === party.id && p.id !== userId)
				.map(({ partyId: _, ...p }) => p),
		}));
	}),

	submit: authed.feedback.submit.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const [party] = await db
			.select({ id: parties.id })
			.from(parties)
			.where(and(eq(parties.id, input.partyId), feedbackOpen, tookPart(userId)));
		if (!party) throw errors.NOT_FOUND();

		const others = new Set(
			(await participants(db, [party.id])).map((p) => p.id).filter((id) => id !== userId),
		);
		if (input.entries.some((e) => !others.has(e.userId))) throw errors.NOT_PARTICIPANT();

		for (const entry of input.entries) {
			const values = {
				noShow: entry.noShow,
				// 오지 않은 사람에게는 칭찬을 남기지 않습니다.
				praises: entry.noShow ? [] : [...new Set(entry.praises)],
				concerns: [...new Set(entry.concerns)],
			};
			await db
				.insert(partyFeedback)
				.values({ partyId: party.id, fromUserId: userId, toUserId: entry.userId, ...values })
				.onConflictDoUpdate({
					target: [partyFeedback.partyId, partyFeedback.fromUserId, partyFeedback.toUserId],
					set: values,
				});
		}

		// 노쇼가 확정된 사람은 그 모임의 방문 기록(도장)을 지웁니다.
		for (const entry of input.entries.filter((e) => e.noShow)) {
			if ((await noShowPartyIds(db, entry.userId, [party.id])).has(party.id)) {
				await db
					.delete(visits)
					.where(and(eq(visits.userId, entry.userId), eq(visits.partyId, party.id)));
			}
		}
		return { submitted: input.entries.length };
	}),
};
