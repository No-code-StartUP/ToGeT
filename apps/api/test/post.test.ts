import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";

let meId: string;

beforeAll(async () => {
	meId = await createUser("나");
	const rally = await createUser("주말랠리");
	const student = await createUser("공부하는이웃");
	await db.insert(schema.posts).values([
		{
			id: "tip",
			category: "tip",
			title: "배드민턴장 준비물",
			body: "라켓을 챙겨요",
			authorId: rally,
			createdAt: "2026-11-24T00:00:00.000Z",
		},
		{
			id: "question",
			category: "question",
			title: "세미나실 예약",
			body: "혼자 예약해도 되나요?",
			authorId: student,
			createdAt: "2026-11-24T01:00:00.000Z",
		},
	]);
});

describe("post API", () => {
	it("lists posts newest first with author nicknames", async () => {
		const list = await clientAs(meId).post.list({});
		expect(list.map((p) => [p.id, p.authorName])).toEqual([
			["question", "공부하는이웃"],
			["tip", "주말랠리"],
		]);
	});

	it("filters by category", async () => {
		const list = await clientAs(meId).post.list({ category: "tip" });
		expect(list.map((p) => p.id)).toEqual(["tip"]);
	});

	it("searches titles and bodies", async () => {
		const me = clientAs(meId);
		expect((await me.post.list({ query: "라켓" })).map((p) => p.id)).toEqual(["tip"]);
		expect((await me.post.list({ query: "세미나" })).map((p) => p.id)).toEqual(["question"]);
		expect(await me.post.list({ query: "없는 글" })).toEqual([]);
		expect(await me.post.list({ query: "%_\\" })).toEqual([
			expect.objectContaining({ id: "question" }),
			expect.objectContaining({ id: "tip" }),
		]);
	});
});
