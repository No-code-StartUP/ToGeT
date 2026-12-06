import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";

let meId: string;
let otherId: string;

const hours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

beforeAll(async () => {
	meId = await createUser("나");
	otherId = await createUser("이웃");
	const base = { category: "sports" as const, place: "체육관", capacity: 4 };
	await db.insert(schema.parties).values([
		// 내가 연 다가오는 모임 둘(늦은 것, 이른 것)
		{
			...base,
			id: "host-later",
			hostId: meId,
			title: "늦은",
			startsAt: hours(72),
			endsAt: hours(74),
		},
		{
			...base,
			id: "host-soon",
			hostId: meId,
			title: "이른",
			startsAt: hours(24),
			endsAt: hours(26),
		},
		// 이웃 모임: 참여 중, 신청 중, 끝난 참여, 끝난 신청, 상관없음
		{
			...base,
			id: "joined",
			hostId: otherId,
			title: "참여",
			startsAt: hours(48),
			endsAt: hours(50),
		},
		{
			...base,
			id: "asked",
			hostId: otherId,
			title: "신청",
			startsAt: hours(30),
			endsAt: hours(32),
		},
		{
			...base,
			id: "past",
			hostId: otherId,
			title: "지난",
			startsAt: hours(-50),
			endsAt: hours(-48),
		},
		{
			...base,
			id: "past-ask",
			hostId: otherId,
			title: "지난 신청",
			startsAt: hours(-30),
			endsAt: hours(-28),
		},
		{ ...base, id: "other", hostId: otherId, title: "남", startsAt: hours(20), endsAt: hours(22) },
	]);
	await db.insert(schema.partyMembers).values([
		{ partyId: "joined", userId: meId },
		{ partyId: "past", userId: meId },
	]);
	await db.insert(schema.partyRequests).values([
		{ partyId: "asked", userId: meId, status: "pending" },
		{ partyId: "past-ask", userId: meId, status: "pending" },
	]);
});

describe("my parties", () => {
	it("lists upcoming parties I host, joined or asked for, then past ones I was in", async () => {
		const mine = await clientAs(meId).party.mine();
		expect(mine.map((p) => [p.id, p.myRole])).toEqual([
			["host-soon", "host"],
			["asked", "pending"],
			["joined", "member"],
			["host-later", "host"],
			["past", "member"],
		]);
		expect(mine[0]).toMatchObject({ hostName: "나", title: "이른" });
	});
});

describe("host history on the party detail", () => {
	it("counts the host's earlier finished parties with their round, newest first", async () => {
		const { hostHistory } = await clientAs(meId).party.get({ id: "joined" });
		expect(hostHistory.count).toBe(2);
		expect(hostHistory.recent.map((p) => [p.id, p.round])).toEqual([
			["past-ask", 2],
			["past", 1],
		]);
		expect((await clientAs(otherId).party.get({ id: "host-soon" })).hostHistory).toEqual({
			count: 0,
			recent: [],
		});
	});
});

describe("party photos", () => {
	const photo = () => new File([new Uint8Array(100)], "shot.jpg", { type: "image/jpeg" });

	it("lets members add photos once the party has started, and shows them to everyone", async () => {
		const detail = await clientAs(meId).party.addPhoto({ id: "past", file: photo() });
		expect(detail.photos).toHaveLength(1);
		expect(detail.photos[0]?.url).toMatch(/^signed:\/\/parties\/past\/.+\.jpg$/);
		// 같은 모임장의 다른 모임에서 지난 모임의 대표 사진으로 보입니다.
		const next = await clientAs(meId).party.get({ id: "joined" });
		const past = next.hostHistory.recent.find((p) => p.id === "past");
		expect(past?.photoUrl).toBe(detail.photos[0]?.url);
		const stranger = await createUser("구경꾼");
		const seen = await clientAs(stranger).party.get({ id: "past" });
		expect(seen.photos).toHaveLength(1);
		expect(seen.canAddPhoto).toBe(false);
	});

	it("refuses photos before the start and from people who were not in it", async () => {
		const [early] = await safe(clientAs(meId).party.addPhoto({ id: "joined", file: photo() }));
		expect(isDefinedError(early) && early.code).toBe("NOT_ALLOWED");
		const stranger = await createUser("남");
		const [outsider] = await safe(clientAs(stranger).party.addPhoto({ id: "past", file: photo() }));
		expect(isDefinedError(outsider) && outsider.code).toBe("NOT_ALLOWED");
		expect((await clientAs(meId).party.get({ id: "joined" })).canAddPhoto).toBe(false);
	});
});
