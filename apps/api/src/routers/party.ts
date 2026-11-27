import { desc, eq } from "drizzle-orm";
import { schema } from "../db";
import { ME_NAME } from "../me";
import { os } from "../orpc";

const { facilities, parties } = schema;

export const partyRouter = {
	list: os.party.list.handler(({ context, input }) =>
		context.db
			.select()
			.from(parties)
			.where(input.category ? eq(parties.category, input.category) : undefined)
			.orderBy(desc(parties.createdAt)),
	),

	create: os.party.create.handler(async ({ context, input, errors }) => {
		const facility = await context.db.query.facilities.findFirst({
			where: eq(facilities.id, input.facilityId),
		});
		if (!facility) throw errors.NOT_FOUND();

		const [party] = await context.db
			.insert(parties)
			.values({ ...input, hostName: ME_NAME, place: facility.name, memberCount: 1 })
			.returning();
		if (!party) throw new Error("Insert returned no row");
		return party;
	}),
};
