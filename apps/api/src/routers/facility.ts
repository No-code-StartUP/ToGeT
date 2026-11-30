import { and, asc, eq, ilike, or } from "drizzle-orm";
import { schema } from "../db";
import { describeAccess, describeArea, distanceMetersSql } from "../geo";
import { authed } from "../orpc";
import { myPlace } from "./profile";

const { facilities } = schema;

export const facilityRouter = {
	list: authed.facility.list.handler(async ({ context, input }) => {
		const place = await myPlace(context.db, context.userId);
		const distance = distanceMetersSql(facilities.lat, facilities.lng, place);
		const pattern = input.query ? `%${input.query.replace(/[\\%_]/g, "")}%` : undefined;

		const rows = await context.db
			.select({
				id: facilities.id,
				name: facilities.name,
				venue: facilities.venue,
				type: facilities.type,
				category: facilities.category,
				sport: facilities.sport,
				sido: facilities.sido,
				sigungu: facilities.sigungu,
				dong: facilities.dong,
				address: facilities.address,
				distanceMeters: distance,
			})
			.from(facilities)
			.where(
				and(
					input.category ? eq(facilities.category, input.category) : undefined,
					input.sport ? eq(facilities.sport, input.sport) : undefined,
					pattern
						? or(
								ilike(facilities.name, pattern),
								ilike(facilities.venue, pattern),
								ilike(facilities.type, pattern),
								ilike(facilities.address, pattern),
							)
						: undefined,
				),
			)
			.orderBy(asc(distance))
			.limit(input.limit);

		return rows.map(({ sido, sigungu, dong, ...row }) => ({
			...row,
			area: describeArea({ sido, sigungu, dong }),
			access: describeAccess(row.distanceMeters),
		}));
	}),
};
