import { asc, eq } from "drizzle-orm";
import { schema } from "../db";
import { authed } from "../orpc";

const { facilities } = schema;

export const facilityRouter = {
	list: authed.facility.list.handler(({ context, input }) =>
		context.db
			.select({
				id: facilities.id,
				name: facilities.name,
				category: facilities.category,
				area: facilities.area,
				access: facilities.access,
				feature: facilities.feature,
			})
			.from(facilities)
			.where(input.category ? eq(facilities.category, input.category) : undefined)
			.orderBy(asc(facilities.rank)),
	),
};
