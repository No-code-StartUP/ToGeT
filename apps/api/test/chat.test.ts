import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db, fakeStorage } from "./client";

let hostId: string;
let guestId: string;
let otherGuestId: string;
let strangerId: string;
let roomId: string;

beforeAll(async () => {
	hostId = await createUser("주말랠리");
	guestId = await createUser("셔틀러");
	otherGuestId = await createUser("스매셔");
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
	({ roomId } = await clientAs(guestId).chat.open({ partyId: "party" }));
});

describe("chat API", () => {
	it("opens one room per party and guest", async () => {
		expect((await clientAs(guestId).chat.open({ partyId: "party" })).roomId).toBe(roomId);
		const other = await clientAs(otherGuestId).chat.open({ partyId: "party" });
		expect(other.roomId).not.toBe(roomId);

		const [own] = await safe(clientAs(hostId).chat.open({ partyId: "party" }));
		expect(isDefinedError(own) && own.code).toBe("OWN_PARTY");
		const [missing] = await safe(clientAs(guestId).chat.open({ partyId: "missing" }));
		expect(isDefinedError(missing) && missing.code).toBe("NOT_FOUND");
	});

	it("shows the room to both sides, each from their own point of view", async () => {
		expect(await clientAs(guestId).chat.room({ roomId })).toMatchObject({
			myRole: "guest",
			partnerName: "주말랠리",
			partnerIntro: "같이 배드민턴 쳐요 모임장",
			party: { id: "party", hostId },
			appointment: null,
		});
		expect(await clientAs(hostId).chat.room({ roomId })).toMatchObject({
			myRole: "host",
			partnerName: "셔틀러",
		});
	});

	it("labels messages as me / partner for each side", async () => {
		expect(await clientAs(guestId).chat.send({ roomId, body: "안녕하세요!" })).toMatchObject({
			sender: "me",
		});
		await clientAs(hostId).chat.send({ roomId, body: "반가워요" });

		const asGuest = await clientAs(guestId).chat.room({ roomId });
		expect(asGuest.messages.map((m) => [m.sender, m.body])).toEqual([
			["me", "안녕하세요!"],
			["partner", "반가워요"],
		]);
		const asHost = await clientAs(hostId).chat.room({ roomId });
		expect(asHost.messages.map((m) => m.sender)).toEqual(["partner", "me"]);
	});

	it("lists my rooms with the last message; the host only sees rooms someone spoke in", async () => {
		const hostRooms = await clientAs(hostId).chat.rooms({});
		expect(hostRooms).toEqual([
			expect.objectContaining({
				id: roomId,
				myRole: "host",
				partnerName: "셔틀러",
				party: { id: "party", title: "같이 배드민턴 쳐요" },
				lastMessage: expect.objectContaining({ body: "반가워요", sender: "me" }),
			}),
		]);
		const guestRooms = await clientAs(guestId).chat.rooms({ partyId: "party" });
		expect(guestRooms.map((r) => [r.partnerName, r.lastMessage?.sender])).toEqual([
			["주말랠리", "partner"],
		]);
		expect(await clientAs(strangerId).chat.rooms({})).toEqual([]);
	});

	it("lets only the host set the appointment, and posts a notice", async () => {
		const at = "2026-12-03T10:00:00.000Z";
		const [notHost] = await safe(
			clientAs(guestId).chat.setAppointment({ roomId, at, spot: "체육관 입구" }),
		);
		expect(isDefinedError(notHost) && notHost.code).toBe("NOT_HOST");

		const room = await clientAs(hostId).chat.setAppointment({ roomId, at, spot: "체육관 입구" });
		expect(room.appointment).toEqual({ at, spot: "체육관 입구" });
		expect(room.messages.at(-1)?.body).toBe(
			"약속을 정했어요 · 12월 3일 (목) 오후 7:00 · 체육관 입구",
		);
		expect((await clientAs(guestId).chat.room({ roomId })).appointment).toEqual({
			at,
			spot: "체육관 입구",
		});
	});

	it("sends photos to private storage and shows them with a signed URL", async () => {
		const file = new File([new Uint8Array(2048)], "court.png", { type: "image/png" });
		const message = await clientAs(guestId).chat.sendImage({ roomId, file });
		expect(message).toMatchObject({ sender: "me", body: "" });
		expect(message.imageUrl).toMatch(new RegExp(`^signed://${roomId}/.+.png$`));
		const stored = fakeStorage.files.get(message.imageUrl?.replace("signed://", "") ?? "");
		expect(stored).toEqual({ size: 2048, contentType: "image/png" });

		const asHost = await clientAs(hostId).chat.room({ roomId });
		expect(asHost.messages.at(-1)).toMatchObject({ sender: "partner", imageUrl: message.imageUrl });
		const [summary] = await clientAs(hostId).chat.rooms({});
		expect(summary?.lastMessage?.body).toBe("사진");
	});

	it("rejects files that are not photos or are over 10MB", async () => {
		const text = new File(["hi"], "note.txt", { type: "text/plain" });
		const [wrongType] = await safe(clientAs(guestId).chat.sendImage({ roomId, file: text }));
		expect(wrongType).toMatchObject({ code: "BAD_REQUEST" });
		const huge = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.jpg", {
			type: "image/jpeg",
		});
		const [tooBig] = await safe(clientAs(guestId).chat.sendImage({ roomId, file: huge }));
		expect(tooBig).toMatchObject({ code: "BAD_REQUEST" });
		const photo = new File([new Uint8Array(10)], "a.jpg", { type: "image/jpeg" });
		const [stranger] = await safe(clientAs(strangerId).chat.sendImage({ roomId, file: photo }));
		expect(isDefinedError(stranger) && stranger.code).toBe("NOT_FOUND");
	});

	it("hides a room from people who are not in it", async () => {
		const [read] = await safe(clientAs(strangerId).chat.room({ roomId }));
		expect(isDefinedError(read) && read.code).toBe("NOT_FOUND");
		const [send] = await safe(clientAs(strangerId).chat.send({ roomId, body: "끼어들기" }));
		expect(isDefinedError(send) && send.code).toBe("NOT_FOUND");
		const [missing] = await safe(clientAs(guestId).chat.send({ roomId: "missing", body: "안녕" }));
		expect(isDefinedError(missing) && missing.code).toBe("NOT_FOUND");
	});
});
