import type { Praise, PublicRecord } from "@app/contract";
import { and, eq, gte, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { type Db, schema } from "./db";

const { parties, partyFeedback, partyMembers } = schema;

/**
 * 출석 규칙. 함께한 모임 = 끝났고, 모임장 말고도 확정된 사람이 있던 모임(혼자 연 모임은 안 셈).
 * 그중 노쇼가 확정되면 결석입니다. 노쇼 확정 = 모임장이 "안 왔어요"를 표시했거나, 참여자
 * 2명 이상이 표시함(한 사람이 앙심으로 찍는 것을 막으려고).
 */
const NO_SHOW_VOTES = 2;

type Participation = { partyId: string; userId: string; hostId: string; facilityId: string | null };

/** 사람들이 함께한 끝난 모임(모임장이었거나 확정된 참여자였던 것). */
async function participations(db: Db, userIds: string[]): Promise<Participation[]> {
	if (userIds.length === 0) return [];
	const finished = and(lt(parties.endsAt, sql`now()`), gte(parties.memberCount, 2));
	const [asHost, asMember] = await Promise.all([
		db
			.select({
				partyId: parties.id,
				userId: parties.hostId,
				hostId: parties.hostId,
				facilityId: parties.facilityId,
			})
			.from(parties)
			.where(and(finished, inArray(parties.hostId, userIds))),
		db
			.select({
				partyId: parties.id,
				userId: partyMembers.userId,
				hostId: parties.hostId,
				facilityId: parties.facilityId,
			})
			.from(partyMembers)
			.innerJoin(parties, eq(partyMembers.partyId, parties.id))
			.where(and(finished, inArray(partyMembers.userId, userIds))),
	]);
	return [...asHost, ...asMember];
}

/** 모임마다 "안 왔어요" 표시. key: `${partyId}:${toUserId}` → 표시한 사람들. */
async function noShowMarks(db: Db, partyIds: string[]) {
	const marks = new Map<string, Set<string>>();
	if (partyIds.length === 0) return marks;
	const rows = await db
		.select({
			partyId: partyFeedback.partyId,
			toUserId: partyFeedback.toUserId,
			fromUserId: partyFeedback.fromUserId,
		})
		.from(partyFeedback)
		.where(and(inArray(partyFeedback.partyId, partyIds), eq(partyFeedback.noShow, true)));
	for (const row of rows) {
		const key = `${row.partyId}:${row.toUserId}`;
		marks.set(key, (marks.get(key) ?? new Set()).add(row.fromUserId));
	}
	return marks;
}

function isNoShow(marks: Map<string, Set<string>>, p: Participation) {
	const by = marks.get(`${p.partyId}:${p.userId}`);
	return !!by && (by.has(p.hostId) || by.size >= NO_SHOW_VOTES);
}

/** 이 사람이 결석으로 확정된 모임 id들(방문 기록을 만들지 않거나 지울 때). */
export async function noShowPartyIds(db: Db, userId: string, partyIds: string[]) {
	if (partyIds.length === 0) return new Set<string>();
	const [rows, marks] = await Promise.all([
		db
			.select({ partyId: parties.id, hostId: parties.hostId })
			.from(parties)
			.where(inArray(parties.id, partyIds)),
		noShowMarks(db, partyIds),
	]);
	return new Set(
		rows.filter((r) => isNoShow(marks, { ...r, userId, facilityId: null })).map((r) => r.partyId),
	);
}

/** 여러 사람의 공개 기록(출석, 출석한 시설 수, 받은 칭찬). */
export async function publicRecords(db: Db, userIds: string[]) {
	const unique = [...new Set(userIds)];
	const records = new Map<string, PublicRecord>(
		unique.map((id) => [
			id,
			{ attendance: { attended: 0, total: 0 }, facilityCount: 0, praises: [] },
		]),
	);
	if (unique.length === 0) return records;

	const rows = await participations(db, unique);
	const [marks, praiseRows] = await Promise.all([
		noShowMarks(db, [...new Set(rows.map((r) => r.partyId))]),
		db
			.select({ toUserId: partyFeedback.toUserId, praises: partyFeedback.praises })
			.from(partyFeedback)
			.where(and(inArray(partyFeedback.toUserId, unique), isNotNull(partyFeedback.praises))),
	]);

	const facilities = new Map<string, Set<string>>();
	for (const row of rows) {
		const record = records.get(row.userId);
		if (!record) continue;
		record.attendance.total += 1;
		if (isNoShow(marks, row)) continue;
		record.attendance.attended += 1;
		if (row.facilityId) {
			facilities.set(row.userId, (facilities.get(row.userId) ?? new Set()).add(row.facilityId));
		}
	}
	const praiseCounts = new Map<string, Map<Praise, number>>();
	for (const row of praiseRows) {
		const counts = praiseCounts.get(row.toUserId) ?? new Map<Praise, number>();
		for (const praise of row.praises) counts.set(praise, (counts.get(praise) ?? 0) + 1);
		praiseCounts.set(row.toUserId, counts);
	}
	for (const [id, record] of records) {
		record.facilityCount = facilities.get(id)?.size ?? 0;
		record.praises = [...(praiseCounts.get(id) ?? [])]
			.map(([praise, count]) => ({ praise, count }))
			.sort((a, b) => b.count - a.count);
	}
	return records;
}

/** 한 사람의 공개 기록. */
export async function publicRecord(db: Db, userId: string) {
	const record = (await publicRecords(db, [userId])).get(userId);
	if (!record) throw new Error("Record missing");
	return record;
}
