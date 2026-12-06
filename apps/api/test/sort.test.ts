import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";
import { insertFacility } from "./fixtures";

let meId: string;

const hour = 3600_000;
const at = (hoursFromNow: number) => new Date(Date.now() + hoursFromNow * hour).toISOString();

// 위도 0.001도 ≈ 111m. 기본 내 장소(행신동 37.6304)에서 북쪽으로 띄웁니다.
beforeAll(async () => {
	meId = await createUser("나");
	const host = await createUser("모임장");
	await insertFacility("near", { lat: 37.6314 });
	await insertFacility("mid", { lat: 37.6354 });
	await insertFacility("far", { lat: 37.6504 });
	const visit = (id: string, userId: string, facilityId: string) => ({
		id,
		userId,
		facilityId,
		visitedOn: "2026-11-01",
		note: "",
	});
	await db
		.insert(schema.visits)
		.values([visit("m1", meId, "mid"), visit("m2", host, "mid"), visit("f1", meId, "far")]);
	await db.insert(schema.reviews).values([
		{ visitId: "m1", userId: meId, facilityId: "mid", rating: 5, body: "좋아요" },
		{ visitId: "m2", userId: host, facilityId: "mid", rating: 4, body: "괜찮아요" },
		{ visitId: "f1", userId: meId, facilityId: "far", rating: 3, body: "보통" },
	]);

	const party = (id: string, facilityId: string | null, startsIn: number, createdAt: string) => ({
		id,
		hostId: host,
		title: id,
		category: "sports" as const,
		facilityId,
		place: "어딘가",
		startsAt: at(startsIn),
		endsAt: at(startsIn + 2),
		capacity: 4,
		tags: [],
		createdAt,
	});
	await db
		.insert(schema.parties)
		.values([
			party("past", "near", -48, "2026-11-01T00:00:00.000Z"),
			party("tomorrow", "far", 24, "2026-11-02T00:00:00.000Z"),
			party("next-week", "mid", 24 * 7, "2026-11-03T00:00:00.000Z"),
			party("soon", null, 3, "2026-11-04T00:00:00.000Z"),
		]);

	const post = (id: string, likeCount: number, commentCount: number, createdAt: string) => ({
		id,
		category: "chat" as const,
		title: id,
		body: id,
		authorId: host,
		likeCount,
		commentCount,
		createdAt,
	});
	await db
		.insert(schema.posts)
		.values([
			post("old-popular", 9, 1, "2026-11-01T00:00:00.000Z"),
			post("talked", 2, 7, "2026-11-02T00:00:00.000Z"),
			post("new", 0, 0, "2026-11-03T00:00:00.000Z"),
		]);
});

describe("sorting lists", () => {
	it("sorts facilities by distance or by rating among nearby ones", async () => {
		const me = clientAs(meId).facility;
		const byDistance = await me.list({ category: "sports" });
		expect(byDistance.map((f) => f.id)).toEqual(["near", "mid", "far"]);
		expect(byDistance.map((f) => f.rating)).toEqual([
			null,
			{ average: 4.5, count: 2 },
			{ average: 3, count: 1 },
		]);

		const byRating = await me.list({ category: "sports", sort: "rating" });
		expect(byRating.map((f) => f.id)).toEqual(["mid", "far", "near"]);
	});

	it("sorts parties by newest, distance or upcoming date", async () => {
		const me = clientAs(meId).party;
		const ids = async (sort?: "latest" | "nearby" | "soonest") =>
			(await me.list(sort ? { sort } : {})).map((p) => p.id);
		// 끝난 모임("past")은 목록에 나오지 않습니다.
		expect(await ids()).toEqual(["soon", "next-week", "tomorrow"]);
		expect(await ids("nearby")).toEqual(["next-week", "tomorrow", "soon"]);
		expect(await ids("soonest")).toEqual(["soon", "tomorrow", "next-week"]);

		// 카드에 보여줄 거리: 시설이 있으면 "도보 N분"/"N.Nkm", 없으면 null.
		const list = await me.list({ sort: "soonest" });
		expect(list[0]?.access).toBeNull();
		expect(list[1]?.access).toMatch(/^(도보 \d+분|\d+\.\dkm)$/);
	});

	it("sorts posts by newest, likes or comments", async () => {
		const me = clientAs(meId).post;
		const ids = async (sort?: "latest" | "likes" | "comments") =>
			(await me.list(sort ? { sort } : {})).map((p) => p.id);
		expect(await ids()).toEqual(["new", "talked", "old-popular"]);
		expect(await ids("likes")).toEqual(["old-popular", "talked", "new"]);
		expect(await ids("comments")).toEqual(["talked", "old-popular", "new"]);
	});
});
