import { desc, eq } from "drizzle-orm";
import { schema } from "../db";
import { os } from "../orpc";

const { parties } = schema;

export const partyRouter = {
	list: os.party.list.handler(({ context, input }) =>
		context.db
			.select()
			.from(parties)
			.where(input.category ? eq(parties.category, input.category) : undefined)
			.orderBy(desc(parties.createdAt)),
	),
};
