import { and, desc, eq, getTableColumns, isNull, lte, or } from "drizzle-orm";
import { type Db, schema } from "../db";
import { distanceMetersSql, facilityLabel } from "../geo";
import { authed } from "../orpc";
import { myPlace } from "./profile";

/** 홈에서 "우리 동네" 모임으로 보는 거리. */
const NEARBY_METERS = 20_000;

const { facilities, parties, profiles } = schema;

/** 모임 행에 모임장 닉네임을 붙여 계약의 `Party` 모양으로 고릅니다. */
export function selectParties(db: Db) {
	return db
		.select({ ...getTableColumns(parties), hostName: profiles.nickname })
		.from(parties)
		.innerJoin(profiles, eq(parties.hostId, profiles.id));
}

export const partyRouter = {
	/** 내 장소에서 가까운(시설이 20km 안) 모임만, 새로 올라온 순서로. */
	list: authed.party.list.handler(async ({ context, input }) => {
		const place = await myPlace(context.db, context.userId);
		const distance = distanceMetersSql(facilities.lat, facilities.lng, place);
		return selectParties(context.db)
			.leftJoin(facilities, eq(parties.facilityId, facilities.id))
			.where(
				and(
					input.category ? eq(parties.category, input.category) : undefined,
					or(isNull(parties.facilityId), lte(distance, NEARBY_METERS)),
				),
			)
			.orderBy(desc(parties.createdAt));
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
