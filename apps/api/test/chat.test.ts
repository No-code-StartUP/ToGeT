import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { client, db } from "./client";

beforeAll(async () => {
	await db.insert(schema.parties).values({
		id: "party",
		title: "같이 배드민턴 쳐요",
		category: "sports",
		hostName: "주말랠리",
		place: "구민체육관",
		startsAt: "2026-11-28T04:00:00.000Z",
		endsAt: "2026-11-28T06:00:00.000Z",
		capacity: 4,
	});
});

describe("chat API", () => {
	it("opens one room per party with the host", async () => {
		const room = await client.chat.room({ partyId: "party" });
		expect(room).toMatchObject({
			partnerName: "주말랠리",
			party: { id: "party" },
			appointment: null,
			messages: [],
		});
		const again = await client.chat.room({ partyId: "party" });
		expect(again.id).toBe(room.id);
	});

	it("sends messages as me, in order", async () => {
		const { id: roomId } = await client.chat.room({ partyId: "party" });
		await client.chat.send({ roomId, body: "안녕하세요!" });
		await client.chat.send({ roomId, body: "7시에 뵐까요?" });
		const room = await client.chat.room({ partyId: "party" });
		expect(room.messages.map((m) => [m.sender, m.body])).toEqual([
			["me", "안녕하세요!"],
			["me", "7시에 뵐까요?"],
		]);
	});

	it("returns NOT_FOUND for an unknown party or room", async () => {
		const [party] = await safe(client.chat.room({ partyId: "missing" }));
		expect(isDefinedError(party) && party.code).toBe("NOT_FOUND");
		const [room] = await safe(client.chat.send({ roomId: "missing", body: "안녕" }));
		expect(isDefinedError(room) && room.code).toBe("NOT_FOUND");
	});
});
