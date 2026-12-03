import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";
import { insertFacility } from "./fixtures";

let hostId: string;
let aId: string;
let bId: string;
let cId: string;

beforeAll(async () => {
	hostId = await createUser("모임장");
	aId = await createUser("에이");
	bId = await createUser("비");
	cId = await createUser("씨");
	await insertFacility("court", { name: "배드민턴장", venue: "구민체육관", capacity: 12 });
	const base = {
		hostId,
		title: "배드민턴",
		category: "sports" as const,
		facilityId: "court",
		place: "구민체육관 배드민턴장",
		startsAt: "2026-12-05T04:00:00.000Z",
		endsAt: "2026-12-05T06:00:00.000Z",
		// 이 파일은 바로 참여 모임을 다룹니다. 승인제는 party-requests.test.ts.
		joinMode: "instant" as const,
	};
	await db.insert(schema.parties).values([
		{ ...base, id: "p3", capacity: 3 },
		{ ...base, id: "p2", capacity: 2 },
	]);
});

describe("party detail and joining", () => {
	it("shows the host first, the facility and my role", async () => {
		const detail = await clientAs(aId).party.get({ id: "p3" });
		expect(detail).toMatchObject({
			myRole: "none",
			isFull: false,
			members: [{ id: hostId, nickname: "모임장", isHost: true }],
			facility: { id: "court", capacity: 12 },
		});
		expect((await clientAs(hostId).party.get({ id: "p3" })).myRole).toBe("host");
	});

	it("joins once even if asked twice, and counts the member", async () => {
		await clientAs(aId).party.join({ id: "p3" });
		const detail = await clientAs(aId).party.join({ id: "p3" });
		expect(detail.myRole).toBe("member");
		expect(detail.party.memberCount).toBe(2);
		expect(detail.members.map((m) => m.nickname)).toEqual(["모임장", "에이"]);
	});

	it("refuses when full and when it is my own party", async () => {
		await clientAs(bId).party.join({ id: "p3" });
		const [full] = await safe(clientAs(cId).party.join({ id: "p3" }));
		expect(isDefinedError(full) && full.code).toBe("FULL");
		expect((await clientAs(cId).party.get({ id: "p3" })).isFull).toBe(true);

		const [own] = await safe(clientAs(hostId).party.join({ id: "p3" }));
		expect(isDefinedError(own) && own.code).toBe("OWN_PARTY");
	});

	it("leaving frees the seat", async () => {
		const detail = await clientAs(bId).party.leave({ id: "p3" });
		expect(detail).toMatchObject({ myRole: "none", isFull: false, party: { memberCount: 2 } });
		expect((await clientAs(bId).party.leave({ id: "p3" })).party.memberCount).toBe(2);
		const [host] = await safe(clientAs(hostId).party.leave({ id: "p3" }));
		expect(isDefinedError(host) && host.code).toBe("OWN_PARTY");
	});

	it("gives the last seat to only one of two people joining at once", async () => {
		const results = await Promise.all([
			safe(clientAs(aId).party.join({ id: "p2" })),
			safe(clientAs(bId).party.join({ id: "p2" })),
		]);
		const errors = results.map(([error]) => (isDefinedError(error) ? error.code : null));
		expect(errors.filter((e) => e === "FULL")).toHaveLength(1);
		expect((await clientAs(cId).party.get({ id: "p2" })).party.memberCount).toBe(2);
	});

	it("returns NOT_FOUND for an unknown party", async () => {
		const [error] = await safe(clientAs(aId).party.get({ id: "missing" }));
		expect(isDefinedError(error) && error.code).toBe("NOT_FOUND");
	});
});
