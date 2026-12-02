import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";
import { insertFacility } from "./fixtures";

let hostId: string;
let aId: string;
let bId: string;
let cId: string;
let pp: string;

const tomorrow = (hours: number) => new Date(Date.now() + (24 + hours) * 3600_000).toISOString();

beforeAll(async () => {
	hostId = await createUser("모임장");
	aId = await createUser("에이");
	bId = await createUser("비");
	cId = await createUser("씨");
	await insertFacility("court", { name: "탁구장", venue: "구민체육관" });
	({ id: pp } = await clientAs(hostId).party.create({
		title: "탁구칠 분",
		category: "sports",
		facilityId: "court",
		description: "",
		startsAt: tomorrow(0),
		endsAt: tomorrow(2),
		capacity: 2,
		tags: [],
		meetingPoint: "정문 앞 벤치",
	}));
});

describe("approval-based joining", () => {
	it("makes new parties approval-based and hides the meeting point from outsiders", async () => {
		const detail = await clientAs(aId).party.get({ id: pp });
		expect(detail).toMatchObject({
			party: { joinMode: "approval", memberCount: 1 },
			myRole: "none",
			meetingPoint: null,
			meetingPointLocked: true,
		});
		const [listed] = await clientAs(aId).party.list({});
		expect(listed).not.toHaveProperty("meetingPoint");
		expect(await clientAs(hostId).party.get({ id: pp })).toMatchObject({
			myRole: "host",
			meetingPoint: "정문 앞 벤치",
			meetingPointLocked: false,
		});
	});

	it("turns joining into a request that opens a chat with the message, without taking a seat", async () => {
		const detail = await clientAs(aId).party.join({ id: pp, message: "라켓 있어요" });
		expect(detail).toMatchObject({ myRole: "pending", party: { memberCount: 1 } });
		// 두 번 신청해도 그대로입니다.
		await clientAs(aId).party.join({ id: pp, message: "또" });

		const [room] = await clientAs(hostId).chat.rooms({ partyId: pp });
		expect(room).toMatchObject({ partnerName: "에이", guestStatus: "pending" });
		const view = await clientAs(hostId).chat.room({ roomId: room?.id ?? "" });
		expect(view.messages.map((m) => [m.sender, m.body])).toEqual([["partner", "라켓 있어요"]]);
		expect(view.meetingPoint).toBe("정문 앞 벤치");

		// 한마디 없이 신청하면 방만 열리고 모임장 목록에는 신청으로 보입니다.
		await clientAs(bId).party.join({ id: pp });
		expect((await clientAs(hostId).chat.rooms({ partyId: pp })).length).toBe(2);
	});

	it("lets only the host approve, and the approved guest sees the meeting point", async () => {
		const [notHost] = await safe(clientAs(bId).party.approve({ id: pp, userId: aId }));
		expect(isDefinedError(notHost) && notHost.code).toBe("NOT_HOST");
		const [noRequest] = await safe(clientAs(hostId).party.approve({ id: pp, userId: cId }));
		expect(isDefinedError(noRequest) && noRequest.code).toBe("NOT_FOUND");

		const asHost = await clientAs(hostId).party.approve({ id: pp, userId: aId });
		expect(asHost.members.map((m) => m.nickname)).toEqual(["모임장", "에이"]);
		expect(asHost.isFull).toBe(true);

		const asGuest = await clientAs(aId).party.get({ id: pp });
		expect(asGuest).toMatchObject({ myRole: "member", meetingPoint: "정문 앞 벤치" });
		const [room] = await clientAs(aId).chat.rooms({ partyId: pp });
		const view = await clientAs(aId).chat.room({ roomId: room?.id ?? "" });
		expect(view).toMatchObject({ guestStatus: "member", meetingPoint: "정문 앞 벤치" });
		expect(view.messages.at(-1)).toMatchObject({ sender: "partner", body: "참여를 확정했어요" });

		// 자리가 다 찼으면 다른 신청은 확정할 수 없습니다.
		const [full] = await safe(clientAs(hostId).party.approve({ id: pp, userId: bId }));
		expect(isDefinedError(full) && full.code).toBe("FULL");
	});

	it("rejecting keeps the person out, and cancelling withdraws a request", async () => {
		await clientAs(aId).party.leave({ id: pp });
		await clientAs(hostId).party.reject({ id: pp, userId: bId });
		expect((await clientAs(bId).party.get({ id: pp })).myRole).toBe("rejected");
		const [again] = await safe(clientAs(bId).party.join({ id: pp }));
		expect(isDefinedError(again) && again.code).toBe("REJECTED");

		await clientAs(cId).party.join({ id: pp });
		const cancelled = await clientAs(cId).party.leave({ id: pp });
		expect(cancelled.myRole).toBe("none");
	});
});

describe("visit records can't be farmed", () => {
	it("skips parties nobody else joined and counts reviews once per facility", async () => {
		const past = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
		const base = {
			hostId,
			title: "지난 모임",
			category: "sports" as const,
			facilityId: "court",
			place: "구민체육관 탁구장",
			startsAt: past(5),
			endsAt: past(3),
			capacity: 4,
		};
		await db.insert(schema.parties).values([
			{ ...base, id: "solo", memberCount: 1 },
			{ ...base, id: "together", memberCount: 2 },
		]);
		const before = await clientAs(hostId).record.overview();
		expect(before.visits.length).toBe(1);

		for (const body of ["좋아요", "또 좋아요", "정말 좋아요"]) {
			await clientAs(hostId).record.createReview({ facilityId: "court", rating: 5, body });
		}
		expect((await clientAs(hostId).record.overview()).trustScore).toBe(2);
	});
});
