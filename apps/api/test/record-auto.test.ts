import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";
import { insertFacility } from "./fixtures";

let hostId: string;
let memberId: string;
let outsiderId: string;

beforeAll(async () => {
	hostId = await createUser("모임장");
	memberId = await createUser("참여자");
	outsiderId = await createUser("구경꾼");
	await insertFacility("court", { name: "배드민턴장", venue: "구민체육관" });
	const base = {
		hostId,
		category: "sports" as const,
		facilityId: "court",
		place: "구민체육관",
		capacity: 4,
	};
	await db.insert(schema.parties).values([
		{
			...base,
			id: "done",
			title: "어제 배드민턴",
			startsAt: "2026-01-10T01:00:00.000Z",
			endsAt: "2026-01-10T03:00:00.000Z",
			memberCount: 3,
		},
		{
			...base,
			id: "later",
			title: "다음 주 배드민턴",
			startsAt: "2099-01-10T01:00:00.000Z",
			endsAt: "2099-01-10T03:00:00.000Z",
			memberCount: 2,
		},
	]);
	await db.insert(schema.partyMembers).values([
		{ partyId: "done", userId: memberId },
		{ partyId: "later", userId: memberId },
	]);
});

describe("visits from finished parties", () => {
	it("records a finished party for the host and members, once", async () => {
		for (const userId of [hostId, memberId]) {
			const first = await clientAs(userId).record.overview();
			expect(first.visits).toEqual([
				expect.objectContaining({
					facilityName: "배드민턴장",
					visitedOn: "2026-01-10",
					note: "어제 배드민턴 · 2명과 함께",
				}),
			]);
			expect(first).toMatchObject({
				neighborCount: 2,
				facilityCount: 1,
				attendance: { attended: 1, total: 1 },
			});
			const again = await clientAs(userId).record.overview();
			expect(again.visits).toHaveLength(1);
		}
	});

	it("does not record parties that have not ended or that I was not part of", async () => {
		expect((await clientAs(outsiderId).record.overview()).visits).toEqual([]);
	});
});
