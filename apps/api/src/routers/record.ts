import { and, asc, eq, gte, isNotNull, lt, or, sql } from "drizzle-orm";
import { noShowPartyIds, publicRecord } from "../attendance";
import { type Db, schema } from "../db";
import { authed } from "../orpc";

const { facilities, parties, partyMembers, reviews, visits } = schema;

/** "2026-12-03" — 모임 시작 시각의 한국 날짜. */
const kstDate = (iso: string) =>
	new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 10);

/**
 * 끝난 모임(내가 모임장이거나 참여한 것)을 방문 기록으로 옮깁니다. 모임 하나당
 * 한 사람에게 한 번만 생기고(visits의 user_id+party_id 유일), 장소가 없는 모임은 건너뜁니다.
 */
async function recordFinishedParties(db: Db, userId: string) {
	const finished = await db
		.select({
			id: parties.id,
			title: parties.title,
			facilityId: parties.facilityId,
			startsAt: parties.startsAt,
			memberCount: parties.memberCount,
		})
		.from(parties)
		.leftJoin(
			partyMembers,
			and(eq(partyMembers.partyId, parties.id), eq(partyMembers.userId, userId)),
		)
		.where(
			and(
				or(eq(parties.hostId, userId), isNotNull(partyMembers.userId)),
				lt(parties.endsAt, sql`now()`),
				isNotNull(parties.facilityId),
				// 혼자 연 모임(아무도 확정되지 않음)은 다녀온 기록으로 세지 않습니다.
				gte(parties.memberCount, 2),
			),
		);
	// 노쇼가 확정된 모임은 다녀온 기록(도장)이 되지 않습니다.
	const noShows = await noShowPartyIds(
		db,
		userId,
		finished.map((p) => p.id),
	);
	const attended = finished.filter((p) => !noShows.has(p.id));
	if (attended.length === 0) return;
	await db
		.insert(visits)
		.values(
			attended.map((party) => {
				const companions = Math.max(0, party.memberCount - 1);
				return {
					userId,
					partyId: party.id,
					facilityId: party.facilityId as string,
					visitedOn: kstDate(party.startsAt),
					note: companions > 0 ? `${party.title} · ${companions}명과 함께` : party.title,
					companionCount: companions,
				};
			}),
		)
		.onConflictDoNothing();
}

/** 시설마다 다녀온 횟수(도장). 많이 간 순서, 같으면 최근에 간 순서. */
function stampsOf(rows: { facilityId: string; facilityName: string; visitedOn: string }[]) {
	const stamps = new Map<
		string,
		{ facilityId: string; facilityName: string; count: number; last: string }
	>();
	for (const row of rows) {
		const stamp = stamps.get(row.facilityId) ?? { ...row, count: 0, last: row.visitedOn };
		stamp.count += 1;
		if (row.visitedOn > stamp.last) stamp.last = row.visitedOn;
		stamps.set(row.facilityId, stamp);
	}
	return [...stamps.values()]
		.sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
		.map(({ facilityId, facilityName, count }) => ({ facilityId, facilityName, count }));
}

export const recordRouter = {
	overview: authed.record.overview.handler(async ({ context }) => {
		await recordFinishedParties(context.db, context.userId);
		const [visitRows, reviewRows, mine] = await Promise.all([
			context.db
				.select({
					id: visits.id,
					facilityId: visits.facilityId,
					facilityName: facilities.name,
					facilityPhotoUrl: facilities.photoUrl,
					visitedOn: visits.visitedOn,
					note: visits.note,
					companionCount: visits.companionCount,
				})
				.from(visits)
				.innerJoin(facilities, eq(visits.facilityId, facilities.id))
				.where(eq(visits.userId, context.userId))
				.orderBy(asc(visits.visitedOn)),
			context.db
				.select({ visitId: reviews.visitId })
				.from(reviews)
				.where(eq(reviews.userId, context.userId)),
			publicRecord(context.db, context.userId),
		]);

		const reviewed = new Set(reviewRows.map((r) => r.visitId));
		const target = visitRows.findLast((v) => !reviewed.has(v.id));

		return {
			attendance: mine.attendance,
			stamps: stampsOf(visitRows),
			praises: mine.praises,
			neighborCount: visitRows.reduce((sum, v) => sum + v.companionCount, 0),
			facilityCount: new Set(visitRows.map((v) => v.facilityId)).size,
			reviewTarget: target
				? { visitId: target.id, facilityId: target.facilityId, facilityName: target.facilityName }
				: null,
			visits: visitRows.map(({ companionCount: _, ...visit }) => visit),
		};
	}),

	createReview: authed.record.createReview.handler(async ({ context, input, errors }) => {
		// 끝난 모임은 overview를 열 때 방문 기록이 되므로, 여기서도 먼저 옮겨 둡니다.
		await recordFinishedParties(context.db, context.userId);
		const [visit] = await context.db
			.select({ id: visits.id, facilityId: visits.facilityId })
			.from(visits)
			.where(and(eq(visits.id, input.visitId), eq(visits.userId, context.userId)));
		if (!visit) throw errors.NOT_VISITED();
		const [already] = await context.db
			.select({ id: reviews.id })
			.from(reviews)
			.where(eq(reviews.visitId, visit.id));
		if (already) throw errors.ALREADY_REVIEWED();

		// 시설과 사람은 방문에서 가져옵니다. 외래키가 이 셋이 맞는지 한 번 더 확인합니다.
		const [review] = await context.db
			.insert(reviews)
			.values({
				visitId: visit.id,
				userId: context.userId,
				facilityId: visit.facilityId,
				rating: input.rating,
				body: input.body,
			})
			.returning({
				id: reviews.id,
				facilityId: reviews.facilityId,
				rating: reviews.rating,
				body: reviews.body,
				createdAt: reviews.createdAt,
			});
		if (!review) throw new Error("Insert returned no row");
		return review;
	}),
};
