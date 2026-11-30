import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";
import { insertFacility } from "./fixtures";

let meId: string;
let otherId: string;

beforeAll(async () => {
	meId = await createUser("나");
	otherId = await createUser("다른이웃");
	await insertFacility("gym", { name: "구민체육관", venue: "구민체육관" });
	await insertFacility("library", {
		name: "구립도서관",
		venue: "구립도서관",
		category: "study",
		sport: null,
	});
	await db.insert(schema.visits).values([
		{
			id: "v1",
			userId: meId,
			facilityId: "gym",
			visitedOn: "2026-10-25",
			note: "셔틀러님과 단식",
			companionCount: 1,
		},
		{
			id: "v2",
			userId: meId,
			facilityId: "library",
			visitedOn: "2026-11-02",
			note: "토익D-30님 외 1명",
			companionCount: 2,
		},
		{
			id: "other",
			userId: otherId,
			facilityId: "gym",
			visitedOn: "2026-11-05",
			note: "다른 사람 기록",
			companionCount: 5,
		},
	]);
	await db
		.insert(schema.reviews)
		.values({ userId: meId, facilityId: "library", body: "오전이 한산해요" });
});

describe("record API", () => {
	it("summarizes only my visits and picks my latest unreviewed facility", async () => {
		const overview = await clientAs(meId).record.overview();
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
		await clientAs(meId).record.createReview({
			facilityId: "gym",
			body: "2층 탈의실이 더 한산해요",
		});
		const overview = await clientAs(meId).record.overview();
		expect(overview.trustScore).toBe(4);
		expect(overview.reviewTarget).toBeNull();
	});

	it("keeps other people's records separate", async () => {
		const overview = await clientAs(otherId).record.overview();
		expect(overview).toMatchObject({ trustScore: 1, neighborCount: 5, facilityCount: 1 });
	});

	it("rejects an empty review and an unknown facility", async () => {
		const me = clientAs(meId);
		const [empty] = await safe(me.record.createReview({ facilityId: "gym", body: "  " }));
		expect(empty).toMatchObject({ code: "BAD_REQUEST" });
		const [missing] = await safe(me.record.createReview({ facilityId: "x", body: "좋아요" }));
		expect(isDefinedError(missing) && missing.code).toBe("NOT_FOUND");
	});
});
