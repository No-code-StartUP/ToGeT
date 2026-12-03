import { isDefinedError, safe } from "@orpc/client";
import { and, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";

let hostId: string;
let memberId: string;
let strangerId: string;

const later = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

beforeAll(async () => {
	hostId = await createUser("주말랠리");
	memberId = await createUser("셔틀러");
	strangerId = await createUser("지나가던이웃");
	await db.insert(schema.parties).values([
		{
			id: "party",
			title: "같이 배드민턴 쳐요",
			category: "sports",
			hostId,
			place: "구민체육관",
			startsAt: later(1),
			endsAt: later(1.1),
			capacity: 4,
			memberCount: 2,
			meetingPoint: "정문 앞",
		},
		{
			id: "alone",
			title: "혼자 연 모임",
			category: "sports",
			hostId,
			place: "구민체육관",
			startsAt: later(2),
			endsAt: later(2.1),
			capacity: 4,
		},
		{
			id: "old",
			title: "한참 전에 끝난 모임",
			category: "sports",
			hostId,
			place: "구민체육관",
			startsAt: later(-20),
			endsAt: later(-19.9),
			capacity: 4,
			memberCount: 2,
		},
	]);
	await db.insert(schema.partyMembers).values([
		{ partyId: "party", userId: memberId },
		{ partyId: "old", userId: memberId },
	]);
});

describe("group chat API", () => {
	it("lets the host and confirmed members talk, with names", async () => {
		expect(
			await clientAs(hostId).chat.sendGroup({ partyId: "party", body: "다들 반가워요" }),
		).toMatchObject({ sender: "me", senderName: "주말랠리", body: "다들 반가워요" });
		await clientAs(memberId).chat.sendGroup({ partyId: "party", body: "5분 늦어요" });

		const room = await clientAs(memberId).chat.group({ partyId: "party" });
		expect(room.meetingPoint).toBe("정문 앞");
		expect(room.members).toEqual([
			{ id: hostId, nickname: "주말랠리", isHost: true },
			{ id: memberId, nickname: "셔틀러", isHost: false },
		]);
		expect(room.messages.map((m) => [m.sender, m.senderName, m.body])).toEqual([
			["partner", "주말랠리", "다들 반가워요"],
			["me", "셔틀러", "5분 늦어요"],
		]);
	});

	it("hides the room from people who are not confirmed", async () => {
		const [read] = await safe(clientAs(strangerId).chat.group({ partyId: "party" }));
		expect(isDefinedError(read) && read.code).toBe("NOT_FOUND");
		const [send] = await safe(
			clientAs(strangerId).chat.sendGroup({ partyId: "party", body: "끼워줘요" }),
		);
		expect(isDefinedError(send) && send.code).toBe("NOT_FOUND");
		const [missing] = await safe(clientAs(hostId).chat.group({ partyId: "missing" }));
		expect(isDefinedError(missing) && missing.code).toBe("NOT_FOUND");
	});

	it("lists my group rooms: two or more people, not long finished", async () => {
		const groups = await clientAs(hostId).chat.groups();
		expect(groups.map((g) => g.party.id)).toEqual(["party"]);
		expect(groups[0]?.lastMessage).toMatchObject({
			body: "5분 늦어요",
			senderName: "셔틀러",
			mine: false,
		});
		expect((await clientAs(memberId).chat.groups()).map((g) => g.party.id)).toEqual(["party"]);
		expect(await clientAs(strangerId).chat.groups()).toEqual([]);
	});

	it("closes the room to someone who left", async () => {
		await db
			.delete(schema.partyMembers)
			.where(
				and(eq(schema.partyMembers.partyId, "party"), eq(schema.partyMembers.userId, memberId)),
			);
		const [read] = await safe(clientAs(memberId).chat.group({ partyId: "party" }));
		expect(isDefinedError(read) && read.code).toBe("NOT_FOUND");
	});
});
