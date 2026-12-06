import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { app, clientAs, createUser } from "./client";
import { insertFacility } from "./fixtures";

let meId: string;

// 위도 0.001도 ≈ 111m. 기본 내 장소(행신동 37.6304, 126.8378)에서 북쪽으로 띄웁니다.
beforeAll(async () => {
	meId = await createUser("나");
	await insertFacility("far", { name: "먼 체육관", lat: 37.6504, sport: "indoor" });
	await insertFacility("near", {
		name: "가까운 배드민턴장",
		type: "배드민턴장",
		lat: 37.6314,
		sport: "badminton",
		capacity: 8,
		isPaid: true,
		fee: "(평일)10000+(주말)12000",
		feeUnitHours: 2,
		weekdayHours: "09:00–18:00",
		closedDays: "매주 월요일",
		homepage: "https://yeyak.goyang.go.kr/",
		phone: "031-000-0000",
		applyMethod: "인터넷",
	});
	await insertFacility("library", {
		name: "행신도서관 동아리실",
		venue: "행신도서관",
		type: "회의실",
		lat: 37.6309,
		category: "study",
		sport: null,
	});
	await insertFacility("parking", {
		name: "주차장",
		type: "기타",
		lat: 37.6305,
		dong: null,
		category: null,
		sport: null,
	});
});

describe("facility API", () => {
	it("lists facilities of a category nearest to my place", async () => {
		const list = await clientAs(meId).facility.list({ category: "sports" });
		expect(list.map((f) => f.id)).toEqual(["near", "far"]);
		expect(list[0]).toMatchObject({
			name: "가까운 배드민턴장",
			type: "배드민턴장",
			category: "sports",
			sport: "badminton",
			area: "행신동",
			access: "도보 3분",
		});
		expect(list[0]?.distanceMeters).toBeGreaterThan(100);
		expect(list[0]?.distanceMeters).toBeLessThan(125);
		expect(list[1]?.access).toBe("2.2km");
	});

	it("narrows sports by sport", async () => {
		const list = await clientAs(meId).facility.list({ category: "sports", sport: "badminton" });
		expect(list.map((f) => f.id)).toEqual(["near"]);
	});

	it("keeps uncategorized places out of purpose lists but finds them by search", async () => {
		const all = await clientAs(meId).facility.list({});
		expect(all[0]).toMatchObject({ id: "parking", area: "고양시 덕양구", category: null });
		const study = await clientAs(meId).facility.list({ category: "study" });
		expect(study.map((f) => f.id)).toEqual(["library"]);
	});

	it("keeps only places big enough for the party (unknown capacity stays)", async () => {
		const list = await clientAs(meId).facility.list({ category: "sports", minCapacity: 10 });
		expect(list.map((f) => f.id)).toEqual(["far"]);
	});

	it("puts places far too big for the group after the rest", async () => {
		await insertFacility("theater", {
			name: "극장",
			lat: 37.6306,
			category: "stage",
			sport: null,
			capacity: 300,
		});
		await insertFacility("hall", {
			name: "소극장",
			lat: 37.6354,
			category: "stage",
			sport: null,
			capacity: 20,
		});
		const ids = async (minCapacity?: number) =>
			(await clientAs(meId).facility.list({ category: "stage", minCapacity })).map((f) => f.id);
		expect(await ids()).toEqual(["theater", "hall"]);
		// 4명이면 30명 넘는 곳은 뒤로, 20명이면 100명 넘는 곳이 뒤로.
		expect(await ids(4)).toEqual(["hall", "theater"]);
	});

	it("hides facilities dropped from the latest data, but still opens them by id", async () => {
		await insertFacility("closed", { name: "문 닫은 체육관", lat: 37.6305, active: false });
		const ids = (await clientAs(meId).facility.list({ category: "sports" })).map((f) => f.id);
		expect(ids).not.toContain("closed");
		const searched = await clientAs(meId).facility.list({ query: "문 닫은" });
		expect(searched).toEqual([]);
		expect(await clientAs(meId).facility.get({ id: "closed" })).toMatchObject({ active: false });
		const [error] = await safe(
			clientAs(meId).party.create({
				title: "닫은 곳 모임",
				category: "sports",
				facilityId: "closed",
				description: "",
				startsAt: new Date(Date.now() + 86_400_000).toISOString(),
				endsAt: new Date(Date.now() + 90_000_000).toISOString(),
				capacity: 4,
				tags: [],
			}),
		);
		expect(isDefinedError(error) && error.code).toBe("NOT_FOUND");
	});

	it("returns one facility with hours, fee, capacity and links", async () => {
		expect(await clientAs(meId).facility.get({ id: "near" })).toMatchObject({
			name: "가까운 배드민턴장",
			capacity: 8,
			feeText: "평일 10,000원 / 주말 12,000원 (2시간 기준)",
			weekdayHours: "09:00–18:00",
			closedDays: "매주 월요일",
			homepage: "https://yeyak.goyang.go.kr/",
			phone: "031-000-0000",
			access: "도보 3분",
		});
		expect((await clientAs(meId).facility.get({ id: "far" })).feeText).toBe("무료");
		const [error] = await safe(clientAs(meId).facility.get({ id: "missing" }));
		expect(isDefinedError(error) && error.code).toBe("NOT_FOUND");
	});

	it("searches names, buildings and types", async () => {
		const me = clientAs(meId);
		expect((await me.facility.list({ query: "배드민턴" })).map((f) => f.id)).toEqual(["near"]);
		expect((await me.facility.list({ query: "행신도서관" })).map((f) => f.id)).toEqual(["library"]);
		expect(await me.facility.list({ query: "없는시설" })).toEqual([]);
	});

	it("finds places by purpose words even when the name doesn't say it", async () => {
		await insertFacility("studio", {
			name: "음악연습실",
			type: "연습실",
			lat: 37.6324,
			category: "practice",
			sport: null,
		});
		const me = clientAs(meId);
		// "합주"는 이름에 없어도 연습·합주 시설로, "스터디"는 스터디·회의 시설로 찾습니다.
		expect((await me.facility.list({ query: "합주" })).map((f) => f.id)).toEqual(["studio"]);
		expect((await me.facility.list({ query: "스터디" })).map((f) => f.id)).toEqual(["library"]);
	});

	it("keeps search results within the radius when asked", async () => {
		const me = clientAs(meId);
		const ids = async (radiusKm?: number) =>
			(await me.facility.list({ query: "체육관", radiusKm })).map((f) => f.id);
		// "먼 체육관"은 2.2km 떨어져 있습니다.
		expect(await ids()).toContain("far");
		expect(await ids(1)).not.toContain("far");
	});

	it("limits the number of results, also over REST", async () => {
		expect(await clientAs(meId).facility.list({ limit: 2 })).toHaveLength(2);
		const rest = await app.request("/api/facilities?category=sports&limit=1", {
			headers: { Authorization: `Bearer ${meId}` },
		});
		expect(rest.status).toBe(200);
		const body = (await rest.json()) as { id: string }[];
		expect(body.map((f) => f.id)).toEqual(["near"]);
	});
});
