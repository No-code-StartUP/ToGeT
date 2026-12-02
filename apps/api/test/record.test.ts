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
		.values({ userId: meId, facilityId: "library", rating: 4, body: "오전이 한산해요" });
});

describe("record API", () => {
	it("summarizes only my visits and picks my latest unreviewed facility", async () => {
		const overview = await clientAs(meId).record.overview();
		expect(overview).toMatchObject({
			attendance: { attended: 0, total: 0 },
			neighborCount: 3,
			facilityCount: 2,
			// 같은 횟수면 최근에 간 곳이 먼저.
			stamps: [
				{ facilityId: "library", facilityName: "구립도서관", count: 1 },
				{ facilityId: "gym", facilityName: "구민체육관", count: 1 },
			],
			praises: [],
			reviewTarget: { facilityId: "gym", facilityName: "구민체육관" },
		});
		expect(overview.visits.map((v) => [v.facilityName, v.visitedOn])).toEqual([
			["구민체육관", "2026-10-25"],
			["구립도서관", "2026-11-02"],
		]);
	});

	it("leaving a review clears the target", async () => {
		const review = await clientAs(meId).record.createReview({
			facilityId: "gym",
			rating: 5,
			body: "2층 탈의실이 더 한산해요",
		});
		expect(review).toMatchObject({ facilityId: "gym", rating: 5 });
		const overview = await clientAs(meId).record.overview();
		expect(overview.reviewTarget).toBeNull();
	});

	it("keeps other people's records separate", async () => {
		const overview = await clientAs(otherId).record.overview();
		expect(overview).toMatchObject({ neighborCount: 5, facilityCount: 1 });
		expect(overview.stamps).toEqual([{ facilityId: "gym", facilityName: "구민체육관", count: 1 }]);
	});

	it("rejects an empty review and a rating outside 1~5", async () => {
		const me = clientAs(meId);
		const [empty] = await safe(
			me.record.createReview({ facilityId: "gym", rating: 3, body: "  " }),
		);
		expect(empty).toMatchObject({ code: "BAD_REQUEST" });
		for (const rating of [0, 6, 3.5]) {
			const [bad] = await safe(
				me.record.createReview({ facilityId: "gym", rating, body: "좋아요" }),
			);
			expect(bad).toMatchObject({ code: "BAD_REQUEST" });
		}
	});

	it("only accepts reviews for facilities I have visited", async () => {
		await insertFacility("pool", { name: "구민수영장", venue: "구민수영장" });
		const me = clientAs(meId);
		// 다른 사람은 다녀왔지만(gym) 나는 안 간 곳, 아무도 안 간 곳, 없는 시설.
		for (const facilityId of ["pool", "x"]) {
			const [error] = await safe(me.record.createReview({ facilityId, rating: 4, body: "좋아요" }));
			expect(isDefinedError(error) && error.code).toBe("NOT_VISITED");
		}
		const [other] = await safe(
			clientAs(otherId).record.createReview({ facilityId: "library", rating: 4, body: "좋아요" }),
		);
		expect(isDefinedError(other) && other.code).toBe("NOT_VISITED");
	});

	it("counts a finished party as a visit before checking", async () => {
		await insertFacility("hall", {
			name: "주민센터 강당",
			venue: "주민센터",
			category: "gathering",
			sport: null,
		});
		await db.insert(schema.parties).values({
			id: "done",
			title: "끝난 모임",
			category: "gathering",
			hostId: otherId,
			facilityId: "hall",
			place: "주민센터 강당",
			startsAt: "2026-11-01T10:00:00.000Z",
			endsAt: "2026-11-01T12:00:00.000Z",
			memberCount: 2,
			capacity: 4,
		});
		const review = await clientAs(otherId).record.createReview({
			facilityId: "hall",
			rating: 3,
			body: "의자가 넉넉해요",
		});
		expect(review.rating).toBe(3);
	});

	it("the database itself refuses values the contract forbids", async () => {
		await expect(
			db.insert(schema.reviews).values({ userId: meId, facilityId: "gym", rating: 9, body: "x" }),
		).rejects.toThrow();
		const party = {
			title: "잘못된 모임",
			category: "sports" as const,
			hostId: meId,
			place: "어딘가",
			startsAt: "2026-12-10T10:00:00.000Z",
			endsAt: "2026-12-10T12:00:00.000Z",
			capacity: 4,
		};
		for (const bad of [
			{ endsAt: "2026-12-10T09:00:00.000Z" },
			{ capacity: 1 },
			{ memberCount: 5 },
			{ category: "music" as "sports" },
		]) {
			await expect(db.insert(schema.parties).values({ ...party, ...bad })).rejects.toThrow();
		}
		await db.insert(schema.parties).values(party);
	});
});
