import { beforeAll, describe, expect, it } from "vitest";
import { app, clientAs, createUser, testEnv } from "./client";
import { insertFacility } from "./fixtures";

let meId: string;

// 위도 0.001도 ≈ 111m. 기본 내 장소(행신동 37.6304, 126.8378)에서 북쪽으로 띄웁니다.
beforeAll(async () => {
	meId = await createUser("나");
	await insertFacility("far", { name: "먼 체육관", lat: 37.6504, categories: ["sports"] });
	await insertFacility("near", {
		name: "가까운 배드민턴장",
		type: "배드민턴장",
		lat: 37.6314,
		categories: ["sports"],
	});
	await insertFacility("library", {
		name: "행신도서관 동아리실",
		venue: "행신도서관",
		type: "회의실",
		lat: 37.6309,
		categories: ["study", "culture"],
	});
	await insertFacility("parking", {
		name: "주차장",
		type: "기타",
		lat: 37.6305,
		dong: null,
		categories: [],
	});
});

describe("facility API", () => {
	it("lists facilities of a category nearest to my place", async () => {
		const list = await clientAs(meId).facility.list({ category: "sports" });
		expect(list.map((f) => f.id)).toEqual(["near", "far"]);
		expect(list[0]).toMatchObject({
			name: "가까운 배드민턴장",
			type: "배드민턴장",
			categories: ["sports"],
			area: "행신동",
			access: "도보 3분",
		});
		expect(list[0]?.distanceMeters).toBeGreaterThan(100);
		expect(list[0]?.distanceMeters).toBeLessThan(125);
		expect(list[1]?.access).toBe("2.2km");
	});

	it("puts multi-purpose rooms under every purpose they fit", async () => {
		const culture = await clientAs(meId).facility.list({ category: "culture" });
		expect(culture.map((f) => f.id)).toEqual(["library"]);
	});

	it("keeps uncategorized places out of purpose lists but finds them by search", async () => {
		const all = await clientAs(meId).facility.list({});
		expect(all[0]).toMatchObject({ id: "parking", area: "고양시 덕양구" });
		const sports = await clientAs(meId).facility.list({ category: "sports" });
		expect(sports.some((f) => f.id === "parking")).toBe(false);
	});

	it("searches names, buildings and types", async () => {
		const me = clientAs(meId);
		expect((await me.facility.list({ query: "배드민턴" })).map((f) => f.id)).toEqual(["near"]);
		expect((await me.facility.list({ query: "행신도서관" })).map((f) => f.id)).toEqual(["library"]);
		expect(await me.facility.list({ query: "없는시설" })).toEqual([]);
	});

	it("limits the number of results, also over REST", async () => {
		expect(await clientAs(meId).facility.list({ limit: 2 })).toHaveLength(2);
		const rest = await app.request(
			"/api/facilities?category=sports&limit=1",
			{ headers: { Authorization: `Bearer ${meId}` } },
			testEnv,
		);
		expect(rest.status).toBe(200);
		const body = (await rest.json()) as { id: string }[];
		expect(body.map((f) => f.id)).toEqual(["near"]);
	});
});
