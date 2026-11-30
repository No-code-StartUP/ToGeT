import { and, asc, eq, gte, ilike, isNull, or } from "drizzle-orm";
import { type Db, schema } from "../db";
import { describeFee } from "../facility-format";
import { describeAccess, describeArea, distanceMetersSql, type Point } from "../geo";
import { authed } from "../orpc";
import { myPlace } from "./profile";

const { facilities: f } = schema;

/** 계약의 `Facility`를 만드는 데 필요한 칸들 + 내 장소에서의 거리. */
function selectFacilities(db: Db, from: Point) {
	const distanceMeters = distanceMetersSql(f.lat, f.lng, from);
	const query = db
		.select({
			id: f.id,
			name: f.name,
			venue: f.venue,
			type: f.type,
			category: f.category,
			sport: f.sport,
			sido: f.sido,
			sigungu: f.sigungu,
			dong: f.dong,
			address: f.address,
			distanceMeters,
			capacity: f.capacity,
			isPaid: f.isPaid,
			fee: f.fee,
			feeUnitHours: f.feeUnitHours,
			weekdayHours: f.weekdayHours,
			weekendHours: f.weekendHours,
			closedDays: f.closedDays,
			homepage: f.homepage,
			phone: f.phone,
			applyMethod: f.applyMethod,
			amenities: f.amenities,
			manager: f.manager,
		})
		.from(f);
	return { query, distanceMeters };
}

type FacilityRow = Awaited<ReturnType<typeof selectFacilities>["query"]>[number];

function toFacility({ sido, sigungu, dong, isPaid, fee, feeUnitHours, ...row }: FacilityRow) {
	return {
		...row,
		area: describeArea({ sido, sigungu, dong }),
		access: describeAccess(row.distanceMeters),
		feeText: describeFee({ isPaid, fee, feeUnitHours }),
	};
}

export const facilityRouter = {
	list: authed.facility.list.handler(async ({ context, input }) => {
		const place = await myPlace(context.db, context.userId);
		const { query, distanceMeters } = selectFacilities(context.db, place);
		const pattern = input.query ? `%${input.query.replace(/[\\%_]/g, "")}%` : undefined;

		const rows = await query
			.where(
				and(
					input.category ? eq(f.category, input.category) : undefined,
					input.sport ? eq(f.sport, input.sport) : undefined,
					input.minCapacity
						? or(isNull(f.capacity), gte(f.capacity, input.minCapacity))
						: undefined,
					pattern
						? or(
								ilike(f.name, pattern),
								ilike(f.venue, pattern),
								ilike(f.type, pattern),
								ilike(f.address, pattern),
							)
						: undefined,
				),
			)
			.orderBy(asc(distanceMeters))
			.limit(input.limit);
		return rows.map(toFacility);
	}),

	get: authed.facility.get.handler(async ({ context, input, errors }) => {
		const place = await myPlace(context.db, context.userId);
		const [row] = await selectFacilities(context.db, place).query.where(eq(f.id, input.id));
		if (!row) throw errors.NOT_FOUND();
		return toFacility(row);
	}),
};
