import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";
import { insertFacility } from "./fixtures";

let meId: string;
let hostId: string;

beforeAll(async () => {
	meId = await createUser("나");
	hostId = await createUser("모임장");
	// 행신동(기본 내 장소)과 서울 중구, 부산 중구.
	await insertFacility("hs-1", { lat: 37.63, lng: 126.83 });
	await insertFacility("hs-2", { lat: 37.632, lng: 126.84 });
	await insertFacility("seoul-junggu", {
		sido: "서울특별시",
		sigungu: "중구",
		dong: "명동",
		lat: 37.56,
		lng: 126.98,
	});
	await insertFacility("busan-junggu", {
		sido: "부산광역시",
		sigungu: "중구",
		dong: "남포동",
		lat: 35.1,
		lng: 129.03,
	});
	const party = {
		hostId,
		title: "모임",
		category: "sports" as const,
		place: "장소",
		// 홈 목록은 끝나지 않은 모임만 보여줘서 늘 앞으로 잡습니다.
		startsAt: new Date(Date.now() + 48 * 3600_000).toISOString(),
		endsAt: new Date(Date.now() + 50 * 3600_000).toISOString(),
		capacity: 4,
	};
	await db.insert(schema.parties).values([
		{ ...party, id: "near-party", facilityId: "hs-1" },
		{ ...party, id: "busan-party", facilityId: "busan-junggu" },
	]);
});

describe("region API", () => {
	it("lists districts and tells same-named ones apart", async () => {
		const list = await clientAs(meId).region.sigungus();
		expect(list).toEqual(
			expect.arrayContaining([
				{ sido: "경기도", sigungu: "고양시 덕양구", label: "고양시 덕양구", facilityCount: 2 },
				{ sido: "서울특별시", sigungu: "중구", label: "서울 중구", facilityCount: 1 },
				{ sido: "부산광역시", sigungu: "중구", label: "부산 중구", facilityCount: 1 },
			]),
		);
	});

	it("lists neighborhoods of a district", async () => {
		const dongs = await clientAs(meId).region.dongs({ sido: "서울특별시", sigungu: "중구" });
		expect(dongs).toEqual([{ dong: "명동", facilityCount: 1 }]);
	});

	it("finds neighborhoods by name across districts", async () => {
		const found = await clientAs(meId).region.searchDongs({ query: "남포" });
		expect(found).toEqual([
			{ sido: "부산광역시", sigungu: "중구", label: "부산 중구", dong: "남포동", facilityCount: 1 },
		]);
		expect(await clientAs(meId).region.searchDongs({ query: "없는동" })).toEqual([]);
	});
});

describe("my place", () => {
	it("shows only parties near my place on the home feed", async () => {
		const ids = (await clientAs(meId).party.list({})).map((p) => p.id);
		expect(ids).toContain("near-party");
		expect(ids).not.toContain("busan-party");
	});

	it("moves my place to the center of the chosen region", async () => {
		const me = clientAs(meId);
		const profile = await me.profile.updatePlace({ sido: "부산광역시", sigungu: "중구" });
		expect(profile.place).toEqual({ name: "부산 중구", lat: 35.1, lng: 129.03 });

		const nearest = await me.facility.list({ limit: 1 });
		expect(nearest[0]?.id).toBe("busan-junggu");
		expect((await me.party.list({})).map((p) => p.id)).toEqual(["busan-party"]);

		const withDong = await me.profile.updatePlace({
			sido: "서울특별시",
			sigungu: "중구",
			dong: "명동",
		});
		expect(withDong.place.name).toBe("서울 중구 명동");
	});

	it("rejects a region with no facilities", async () => {
		const [error] = await safe(
			clientAs(meId).profile.updatePlace({ sido: "없는도", sigungu: "없는구" }),
		);
		expect(isDefinedError(error) && error.code).toBe("NOT_FOUND");
	});
});
