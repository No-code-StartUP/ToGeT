import { desc, eq, getTableColumns } from "drizzle-orm";
import { type Db, schema } from "../db";
import { facilityLabel } from "../geo";
import { authed } from "../orpc";

const { facilities, parties, profiles } = schema;

/** 모임 행에 모임장 닉네임을 붙여 계약의 `Party` 모양으로 고릅니다. */
export function selectParties(db: Db) {
	return db
		.select({ ...getTableColumns(parties), hostName: profiles.nickname })
		.from(parties)
		.innerJoin(profiles, eq(parties.hostId, profiles.id));
}

export const partyRouter = {
	list: authed.party.list.handler(({ context, input }) =>
		selectParties(context.db)
			.where(input.category ? eq(parties.category, input.category) : undefined)
			.orderBy(desc(parties.createdAt)),
	),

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
