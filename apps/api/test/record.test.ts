import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { client, db } from "./client";

beforeAll(async () => {
	await db.insert(schema.facilities).values([
		{ id: "gym", name: "구민체육관", category: "sports", area: "행신동", access: "도보 6분" },
		{ id: "library", name: "구립도서관", category: "study", area: "행신동", access: "도보 8분" },
	]);
	await db.insert(schema.visits).values([
		{
			id: "v1",
			facilityId: "gym",
			visitedOn: "2026-10-25",
			note: "셔틀러님과 단식",
			companionCount: 1,
		},
		{
			id: "v2",
			facilityId: "library",
			visitedOn: "2026-11-02",
			note: "토익D-30님 외 1명",
			companionCount: 2,
		},
	]);
	await db.insert(schema.reviews).values({ facilityId: "library", body: "오전이 한산해요" });
});

describe("record API", () => {
	it("summarizes visits and picks the latest unreviewed facility", async () => {
		const overview = await client.record.overview();
		expect(overview).toMatchObject({
			trustScore: 3,
			neighborCount: 3,
			facilityCount: 2,
			reviewTarget: { facilityId: "gym", facilityName: "구민체육관" },
		});
		expect(overview.visits.map((v) => [v.facilityName, v.visitedOn])).toEqual([
			["구민체육관", "2026-10-25"],
			["구립도서관", "2026-11-02"],
		]);
	});

	it("leaving a review raises trust and clears the target", async () => {
		await client.record.createReview({ facilityId: "gym", body: "2층 탈의실이 더 한산해요" });
		const overview = await client.record.overview();
		expect(overview.trustScore).toBe(4);
		expect(overview.reviewTarget).toBeNull();
	});

	it("rejects an empty review and an unknown facility", async () => {
		const [empty] = await safe(client.record.createReview({ facilityId: "gym", body: "  " }));
		expect(empty).toMatchObject({ code: "BAD_REQUEST" });
		const [missing] = await safe(client.record.createReview({ facilityId: "x", body: "좋아요" }));
		expect(isDefinedError(missing) && missing.code).toBe("NOT_FOUND");
	});
});
