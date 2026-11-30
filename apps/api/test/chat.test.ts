import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";

let hostId: string;
let guestId: string;
let strangerId: string;

beforeAll(async () => {
	hostId = await createUser("주말랠리");
	guestId = await createUser("셔틀러");
	strangerId = await createUser("지나가던이웃");
	await db.insert(schema.parties).values({
		id: "party",
		title: "같이 배드민턴 쳐요",
		category: "sports",
		hostId,
		place: "구민체육관",
		startsAt: "2026-11-28T04:00:00.000Z",
		endsAt: "2026-11-28T06:00:00.000Z",
		capacity: 4,
	});
});

describe("chat API", () => {
	it("opens one room per party and guest, with the host as partner", async () => {
		const room = await clientAs(guestId).chat.room({ partyId: "party" });
		expect(room).toMatchObject({
			partnerName: "주말랠리",
			partnerIntro: "같이 배드민턴 쳐요 모임장",
			party: { id: "party", hostId },
			appointment: null,
			messages: [],
		});
		const again = await clientAs(guestId).chat.room({ partyId: "party" });
		expect(again.id).toBe(room.id);
		const other = await clientAs(strangerId).chat.room({ partyId: "party" });
		expect(other.id).not.toBe(room.id);
	});

	it("labels messages from each side's point of view", async () => {
		const { id: roomId } = await clientAs(guestId).chat.room({ partyId: "party" });
		expect(await clientAs(guestId).chat.send({ roomId, body: "안녕하세요!" })).toMatchObject({
			sender: "me",
		});
		await clientAs(hostId).chat.send({ roomId, body: "반가워요" });

		const room = await clientAs(guestId).chat.room({ partyId: "party" });
		expect(room.messages.map((m) => [m.sender, m.body])).toEqual([
			["me", "안녕하세요!"],
			["partner", "반가워요"],
		]);
	});

	it("does not let the host open a room with themself", async () => {
		const [error] = await safe(clientAs(hostId).chat.room({ partyId: "party" }));
		expect(isDefinedError(error) && error.code).toBe("OWN_PARTY");
	});

	it("hides a room from people who are not in it", async () => {
		const { id: roomId } = await clientAs(guestId).chat.room({ partyId: "party" });
		const [error] = await safe(clientAs(strangerId).chat.send({ roomId, body: "끼어들기" }));
		expect(isDefinedError(error) && error.code).toBe("NOT_FOUND");
	});

	it("returns NOT_FOUND for an unknown party or room", async () => {
		const [party] = await safe(clientAs(guestId).chat.room({ partyId: "missing" }));
		expect(isDefinedError(party) && party.code).toBe("NOT_FOUND");
		const [room] = await safe(clientAs(guestId).chat.send({ roomId: "missing", body: "안녕" }));
		expect(isDefinedError(room) && room.code).toBe("NOT_FOUND");
	});
});
