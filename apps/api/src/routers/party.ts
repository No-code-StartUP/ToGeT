import { and, asc, desc, eq, getTableColumns, isNull, lte, or, sql } from "drizzle-orm";
import { type Db, schema } from "../db";
import { distanceMetersSql, facilityLabel } from "../geo";
import { authed } from "../orpc";
import { findFacility } from "./facility";
import { myPlace } from "./profile";

/** 홈에서 "우리 동네" 모임으로 보는 거리. */
const NEARBY_METERS = 20_000;

const { facilities, parties, partyMembers, profiles } = schema;

/** 모임 행에 모임장 닉네임을 붙여 계약의 `Party` 모양으로 고릅니다. */
export function selectParties(db: Db) {
	return db
		.select({ ...getTableColumns(parties), hostName: profiles.nickname })
		.from(parties)
		.innerJoin(profiles, eq(parties.hostId, profiles.id));
}

/** 모임 상세. 없으면 null. */
async function partyDetail(db: Db, userId: string, id: string) {
	const [party] = await selectParties(db).where(eq(parties.id, id));
	if (!party) return null;
	const [members, facility] = await Promise.all([
		db
			.select({ id: profiles.id, nickname: profiles.nickname })
			.from(partyMembers)
			.innerJoin(profiles, eq(partyMembers.userId, profiles.id))
			.where(eq(partyMembers.partyId, id))
			.orderBy(asc(partyMembers.joinedAt)),
		party.facilityId ? findFacility(db, userId, party.facilityId) : null,
	]);
	const myRole: "host" | "member" | "none" =
		party.hostId === userId ? "host" : members.some((m) => m.id === userId) ? "member" : "none";
	return {
		party,
		facility,
		members: [
			{ id: party.hostId, nickname: party.hostName, isHost: true },
			...members.map((m) => ({ ...m, isHost: false })),
		],
		myRole,
		isFull: party.memberCount >= party.capacity,
	};
}

export const partyRouter = {
	/** 내 장소에서 가까운(시설이 20km 안) 모임만, 새로 올라온 순서로. */
	list: authed.party.list.handler(async ({ context, input }) => {
		const place = await myPlace(context.db, context.userId);
		const distance = distanceMetersSql(facilities.lat, facilities.lng, place);
		const order = {
			latest: [desc(parties.createdAt)],
			// 장소 없는 모임은 맨 뒤.
			nearby: [sql`${distance} asc nulls last`, desc(parties.createdAt)],
			// 다가오는 모임을 가까운 일정부터, 지난 모임은 그 뒤에 최근 것부터.
			soonest: [
				sql`${parties.endsAt} < now()`,
				sql`case when ${parties.endsAt} >= now() then ${parties.startsAt} end asc`,
				desc(parties.startsAt),
			],
		}[input.sort];
		return selectParties(context.db)
			.leftJoin(facilities, eq(parties.facilityId, facilities.id))
			.where(
				and(
					input.category ? eq(parties.category, input.category) : undefined,
					or(isNull(parties.facilityId), lte(distance, NEARBY_METERS)),
				),
			)
			.orderBy(...order);
	}),

	get: authed.party.get.handler(async ({ context, input, errors }) => {
		const detail = await partyDetail(context.db, context.userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	join: authed.party.join.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		await db.transaction(async (tx) => {
			// 모임 행을 잠가서 마지막 자리를 두 사람이 동시에 가져가지 못하게 합니다.
			const [party] = await tx
				.select({
					hostId: parties.hostId,
					memberCount: parties.memberCount,
					capacity: parties.capacity,
				})
				.from(parties)
				.where(eq(parties.id, input.id))
				.for("update");
			if (!party) throw errors.NOT_FOUND();
			if (party.hostId === userId) throw errors.OWN_PARTY();
			const [already] = await tx
				.select({ userId: partyMembers.userId })
				.from(partyMembers)
				.where(and(eq(partyMembers.partyId, input.id), eq(partyMembers.userId, userId)));
			if (already) return;
			if (party.memberCount >= party.capacity) throw errors.FULL();
			await tx.insert(partyMembers).values({ partyId: input.id, userId });
			await tx
				.update(parties)
				.set({ memberCount: sql`${parties.memberCount} + 1` })
				.where(eq(parties.id, input.id));
		});
		const detail = await partyDetail(db, userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	leave: authed.party.leave.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		await db.transaction(async (tx) => {
			const [party] = await tx
				.select({ hostId: parties.hostId })
				.from(parties)
				.where(eq(parties.id, input.id))
				.for("update");
			if (!party) throw errors.NOT_FOUND();
			if (party.hostId === userId) throw errors.OWN_PARTY();
			const removed = await tx
				.delete(partyMembers)
				.where(and(eq(partyMembers.partyId, input.id), eq(partyMembers.userId, userId)))
				.returning({ userId: partyMembers.userId });
			if (removed.length > 0) {
				await tx
					.update(parties)
					.set({ memberCount: sql`${parties.memberCount} - 1` })
					.where(eq(parties.id, input.id));
			}
		});
		const detail = await partyDetail(db, userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	create: authed.party.create.handler(async ({ context, input, errors }) => {
		const facility = await context.db.query.facilities.findFirst({
			where: eq(facilities.id, input.facilityId),
		});
		if (!facility) throw errors.NOT_FOUND();

		const [inserted] = await context.db
			.insert(parties)
			.values({ ...input, hostId: context.userId, place: facilityLabel(facility), memberCount: 1 })
			.returning({ id: parties.id });
		if (!inserted) throw new Error("Insert returned no row");
		const [party] = await selectParties(context.db).where(eq(parties.id, inserted.id));
		if (!party) throw new Error("Inserted party not found");
		return party;
	}),
};
