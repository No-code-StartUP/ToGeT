import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";
import { insertFacility } from "./fixtures";

let hostId: string;
let aId: string;
let bId: string;
let cId: string;
let outsiderId: string;

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

beforeAll(async () => {
	hostId = await createUser("모임장");
	aId = await createUser("에이");
	bId = await createUser("비");
	cId = await createUser("씨");
	outsiderId = await createUser("구경꾼");
	await insertFacility("court", { name: "탁구장", venue: "구민체육관" });
	const base = {
		hostId,
		category: "sports" as const,
		facilityId: "court",
		place: "구민체육관 탁구장",
		capacity: 6,
	};
	await db.insert(schema.parties).values([
		{
			...base,
			id: "done",
			title: "어제 탁구",
			startsAt: hoursAgo(26),
			endsAt: hoursAgo(24),
			memberCount: 4,
		},
		// 끝난 지 7일이 넘으면 평가할 수 없습니다.
		{
			...base,
			id: "old",
			title: "지난달 탁구",
			startsAt: hoursAgo(24 * 10),
			endsAt: hoursAgo(24 * 10 - 2),
			memberCount: 2,
		},
		{
			...base,
			id: "solo",
			title: "혼자 연 모임",
			startsAt: hoursAgo(5),
			endsAt: hoursAgo(3),
			memberCount: 1,
		},
	]);
	await db.insert(schema.partyMembers).values([
		{ partyId: "done", userId: aId },
		{ partyId: "done", userId: bId },
		{ partyId: "done", userId: cId },
		{ partyId: "old", userId: aId },
	]);
});

describe("feedback after a party", () => {
	it("asks the people who took part, within 7 days, about everyone else", async () => {
		const [target, ...rest] = await clientAs(aId).feedback.pending();
		expect(rest).toEqual([]);
		expect(target?.party).toMatchObject({ id: "done", title: "어제 탁구" });
		expect(target?.people.map((p) => [p.nickname, p.isHost])).toEqual([
			["모임장", true],
			["비", false],
			["씨", false],
		]);
		expect(await clientAs(outsiderId).feedback.pending()).toEqual([]);
	});

	it("only takes feedback from and about people who were there", async () => {
		const entry = { userId: bId, praises: ["kind" as const] };
		const [outsider] = await safe(
			clientAs(outsiderId).feedback.submit({ partyId: "done", entries: [entry] }),
		);
		expect(isDefinedError(outsider) && outsider.code).toBe("NOT_FOUND");
		const [closed] = await safe(
			clientAs(aId).feedback.submit({ partyId: "old", entries: [{ userId: hostId }] }),
		);
		expect(isDefinedError(closed) && closed.code).toBe("NOT_FOUND");
		for (const userId of [outsiderId, aId]) {
			const [wrong] = await safe(
				clientAs(aId).feedback.submit({ partyId: "done", entries: [{ userId }] }),
			);
			expect(isDefinedError(wrong) && wrong.code).toBe("NOT_PARTICIPANT");
		}
	});

	it("adds up praises on the receiver's record and stops asking the sender", async () => {
		await clientAs(aId).feedback.submit({
			partyId: "done",
			entries: [{ userId: bId, praises: ["on_time", "kind"] }],
		});
		await clientAs(cId).feedback.submit({
			partyId: "done",
			entries: [{ userId: bId, praises: ["on_time"], concerns: [] }],
		});
		expect((await clientAs(bId).record.overview()).praises).toEqual([
			{ praise: "on_time", count: 2 },
			{ praise: "kind", count: 1 },
		]);
		expect(await clientAs(aId).feedback.pending()).toEqual([]);
	});

	it("counts a no-show only when the host or two people mark it, and takes the stamp away", async () => {
		const overview = (id: string) => clientAs(id).record.overview();
		expect((await overview(cId)).visits).toHaveLength(1);

		// 한 사람만 표시하면 아직 결석이 아닙니다.
		await clientAs(aId).feedback.submit({
			partyId: "done",
			entries: [{ userId: cId, noShow: true, praises: ["kind"] }],
		});
		expect((await overview(cId)).attendance).toEqual({ attended: 1, total: 1 });

		// 두 번째 사람이 표시하면 결석이 되고 도장이 사라집니다. 노쇼에 붙은 칭찬은 남지 않습니다.
		await clientAs(bId).feedback.submit({
			partyId: "done",
			entries: [{ userId: cId, noShow: true }],
		});
		const c = await overview(cId);
		expect(c.attendance).toEqual({ attended: 0, total: 1 });
		expect(c.visits).toEqual([]);
		expect(c.praises).toEqual([]);

		// 모임장은 혼자 표시해도 확정됩니다.
		await clientAs(hostId).feedback.submit({
			partyId: "done",
			entries: [{ userId: bId, noShow: true }],
		});
		expect((await overview(bId)).attendance).toEqual({ attended: 0, total: 1 });
	});

	it("shows attendance next to party members, and a requester's record to the host only", async () => {
		const detail = await clientAs(outsiderId).party.get({ id: "done" });
		expect(detail.members.map((m) => [m.nickname, m.attendance])).toEqual([
			// 모임장은 열흘 전 모임(에이와 함께)도 있어서 2번.
			["모임장", { attended: 2, total: 2 }],
			["에이", { attended: 2, total: 2 }],
			["비", { attended: 0, total: 1 }],
			["씨", { attended: 0, total: 1 }],
		]);

		await db.insert(schema.parties).values({
			id: "next",
			hostId,
			title: "다음 탁구",
			category: "sports",
			facilityId: "court",
			place: "구민체육관 탁구장",
			startsAt: hoursAgo(-48),
			endsAt: hoursAgo(-50),
			memberCount: 1,
			capacity: 4,
			joinMode: "approval",
		});
		await clientAs(aId).party.join({ id: "next", message: "또 쳐요" });
		const [room] = await clientAs(hostId).chat.rooms({ partyId: "next" });
		const asHost = await clientAs(hostId).chat.room({ roomId: room?.id ?? "" });
		expect(asHost.guestRecord).toEqual({
			attendance: { attended: 2, total: 2 },
			facilityCount: 1,
			praises: [],
		});
		const asGuest = await clientAs(aId).chat.room({ roomId: room?.id ?? "" });
		expect(asGuest.guestRecord).toBeNull();
	});
});
