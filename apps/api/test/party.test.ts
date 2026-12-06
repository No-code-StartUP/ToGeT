import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";
import { insertFacility } from "./fixtures";

let hostId: string;
let meId: string;

const base = {
	place: "구민체육관",
	// 홈 목록은 끝나지 않은 모임만 보여줘서 늘 앞으로 잡습니다.
	startsAt: new Date(Date.now() + 48 * 3600_000).toISOString(),
	endsAt: new Date(Date.now() + 50 * 3600_000).toISOString(),
	capacity: 4,
};

beforeAll(async () => {
	hostId = await createUser("테스터");
	meId = await createUser("나");
	await insertFacility("fac-1", { name: "배드민턴장", venue: "구민체육관" });
	await db.insert(schema.parties).values([
		{
			...base,
			id: "older",
			hostId,
			title: "배드민턴",
			category: "sports",
			tags: ["초보 환영"],
			createdAt: "2026-11-24T00:00:00.000Z",
		},
		{
			...base,
			id: "newer",
			hostId,
			title: "토익 스터디",
			category: "study",
			tags: [],
			createdAt: "2026-11-24T01:00:00.000Z",
		},
	]);
});

const input = {
	title: "같이 배드민턴 쳐요",
	category: "sports" as const,
	facilityId: "fac-1",
	description: "처음이신 분도 환영해요",
	// 지난 시간으로는 열 수 없어서 늘 내일로 잡습니다.
	startsAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
	endsAt: new Date(Date.now() + 29 * 3600_000).toISOString(),
	capacity: 4,
	tags: ["배드민턴"],
};

describe("party API", () => {
	it("lists parties newest first with the host nickname and ISO times", async () => {
		const list = await clientAs(meId).party.list({});
		expect(list.slice(-2).map((p) => p.id)).toEqual(["newer", "older"]);
		expect(list.at(-1)).toMatchObject({
			tags: ["초보 환영"],
			memberCount: 1,
			hostId,
			hostName: "테스터",
			startsAt: base.startsAt,
		});
	});

	it("filters by category", async () => {
		const list = await clientAs(meId).party.list({ category: "study" });
		expect(list.map((p) => p.id)).toEqual(["newer"]);
	});

	it("creates a party at the chosen facility as the logged-in user", async () => {
		const party = await clientAs(meId).party.create(input);
		expect(party).toMatchObject({
			title: input.title,
			hostId: meId,
			hostName: "나",
			place: "구민체육관 배드민턴장",
			facilityId: "fac-1",
			memberCount: 1,
			tags: ["배드민턴"],
		});
		const list = await clientAs(meId).party.list({});
		expect(list[0]?.id).toBe(party.id);
	});

	it("returns NOT_FOUND for an unknown facility", async () => {
		const [error] = await safe(clientAs(meId).party.create({ ...input, facilityId: "missing" }));
		expect(isDefinedError(error) && error.code).toBe("NOT_FOUND");
	});

	it("refuses a start time that has already passed", async () => {
		const past = { startsAt: "2026-01-01T04:00:00.000Z", endsAt: "2026-01-01T06:00:00.000Z" };
		const [error] = await safe(clientAs(meId).party.create({ ...input, ...past }));
		expect(error).toMatchObject({ code: "BAD_REQUEST" });
	});

	it("rejects an end time before the start time", async () => {
		const [error] = await safe(clientAs(meId).party.create({ ...input, endsAt: input.startsAt }));
		expect(error).toMatchObject({ code: "BAD_REQUEST" });
	});
});
