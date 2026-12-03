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
	await db.insert(schema.reviews).values({
		visitId: "v2",
		userId: meId,
		facilityId: "library",
		rating: 4,
		body: "오전이 한산해요",
	});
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
			reviewTarget: { visitId: "v1", facilityId: "gym", facilityName: "구민체육관" },
		});
		expect(overview.visits.map((v) => [v.facilityName, v.visitedOn])).toEqual([
			["구민체육관", "2026-10-25"],
			["구립도서관", "2026-11-02"],
		]);
	});

	it("leaving a review clears the target, and a visit takes only one review", async () => {
		const input = { visitId: "v1", rating: 5, body: "2층 탈의실이 더 한산해요" };
		const review = await clientAs(meId).record.createReview(input);
		expect(review).toMatchObject({ facilityId: "gym", rating: 5 });
		const overview = await clientAs(meId).record.overview();
		expect(overview.reviewTarget).toBeNull();
		const [again] = await safe(clientAs(meId).record.createReview(input));
		expect(isDefinedError(again) && again.code).toBe("ALREADY_REVIEWED");
	});

	it("keeps other people's records separate", async () => {
		const overview = await clientAs(otherId).record.overview();
		expect(overview).toMatchObject({ neighborCount: 5, facilityCount: 1 });
		expect(overview.stamps).toEqual([{ facilityId: "gym", facilityName: "구민체육관", count: 1 }]);
	});

	it("rejects an empty review and a rating outside 1~5", async () => {
		const me = clientAs(meId);
		const [empty] = await safe(me.record.createReview({ visitId: "v1", rating: 3, body: "  " }));
		expect(empty).toMatchObject({ code: "BAD_REQUEST" });
		for (const rating of [0, 6, 3.5]) {
			const [bad] = await safe(me.record.createReview({ visitId: "v1", rating, body: "좋아요" }));
			expect(bad).toMatchObject({ code: "BAD_REQUEST" });
		}
	});

	it("only accepts reviews for my own visits", async () => {
		// 남의 방문(other), 없는 방문.
		for (const visitId of ["other", "x"]) {
			const [error] = await safe(
				clientAs(meId).record.createReview({ visitId, rating: 4, body: "좋아요" }),
			);
			expect(isDefinedError(error) && error.code).toBe("NOT_VISITED");
		}
	});

	it("the database ties a review to that person's visit to that facility", async () => {
		await insertFacility("pool", { name: "구민수영장", venue: "구민수영장" });
		// 방문은 gym인데 후기는 pool, 남의 방문에 내 후기 → 외래키가 막습니다.
		await expect(
			db
				.insert(schema.reviews)
				.values({ visitId: "other", userId: otherId, facilityId: "pool", rating: 4, body: "x" }),
		).rejects.toThrow();
		await expect(
			db
				.insert(schema.reviews)
				.values({ visitId: "other", userId: meId, facilityId: "gym", rating: 4, body: "x" }),
		).rejects.toThrow();
	});

	it("turns a finished party into a visit I can review", async () => {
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
		// 기록 탭을 열면 끝난 모임이 방문 기록이 되고, 그 방문에 후기를 남깁니다.
		const { visits } = await clientAs(otherId).record.overview();
		const hall = visits.find((v) => v.facilityId === "hall");
		expect(hall).toBeDefined();
		const review = await clientAs(otherId).record.createReview({
			visitId: hall?.id ?? "",
			rating: 3,
			body: "의자가 넉넉해요",
		});
		expect(review.rating).toBe(3);
	});

	it("the database itself refuses values the contract forbids", async () => {
		await expect(
			db
				.insert(schema.reviews)
				.values({ visitId: "other", userId: otherId, facilityId: "gym", rating: 9, body: "x" }),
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
