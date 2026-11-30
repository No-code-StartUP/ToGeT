import { asc, eq } from "drizzle-orm";
import { schema } from "../db";
import { os } from "../orpc";

const { facilities, reviews, visits } = schema;

export const recordRouter = {
	overview: os.record.overview.handler(async ({ context }) => {
		const [visitRows, reviewRows] = await Promise.all([
			context.db
				.select({
					id: visits.id,
					facilityId: visits.facilityId,
					facilityName: facilities.name,
					visitedOn: visits.visitedOn,
					note: visits.note,
					companionCount: visits.companionCount,
				})
				.from(visits)
				.innerJoin(facilities, eq(visits.facilityId, facilities.id))
				.orderBy(asc(visits.visitedOn)),
			context.db.select({ facilityId: reviews.facilityId }).from(reviews),
		]);

		const reviewed = new Set(reviewRows.map((r) => r.facilityId));
		const target = visitRows.findLast((v) => !reviewed.has(v.facilityId));

		return {
			trustScore: Math.min(10, visitRows.length + reviewRows.length),
			neighborCount: visitRows.reduce((sum, v) => sum + v.companionCount, 0),
			facilityCount: new Set(visitRows.map((v) => v.facilityId)).size,
			reviewTarget: target
				? { facilityId: target.facilityId, facilityName: target.facilityName }
				: null,
			visits: visitRows.map(({ companionCount: _, ...visit }) => visit),
		};
	}),

	createReview: os.record.createReview.handler(async ({ context, input, errors }) => {
		const facility = await context.db.query.facilities.findFirst({
			where: eq(facilities.id, input.facilityId),
		});
		if (!facility) throw errors.NOT_FOUND();

		const [review] = await context.db.insert(reviews).values(input).returning();
		if (!review) throw new Error("Insert returned no row");
		return review;
	}),
};
