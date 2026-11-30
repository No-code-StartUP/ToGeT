import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { client, db } from "./client";

beforeAll(async () => {
	await db.insert(schema.posts).values([
		{
			id: "tip",
			category: "tip",
			title: "배드민턴장 준비물",
			body: "라켓을 챙겨요",
			authorName: "주말랠리",
			createdAt: "2026-11-24T00:00:00.000Z",
		},
		{
			id: "question",
			category: "question",
			title: "세미나실 예약",
			body: "혼자 예약해도 되나요?",
			authorName: "공부하는이웃",
			createdAt: "2026-11-24T01:00:00.000Z",
		},
	]);
});

describe("post API", () => {
	it("lists posts newest first", async () => {
		const list = await client.post.list({});
		expect(list.map((p) => p.id)).toEqual(["question", "tip"]);
	});

	it("filters by category", async () => {
		const list = await client.post.list({ category: "tip" });
		expect(list.map((p) => p.id)).toEqual(["tip"]);
	});

	it("searches titles and bodies", async () => {
		expect((await client.post.list({ query: "라켓" })).map((p) => p.id)).toEqual(["tip"]);
		expect((await client.post.list({ query: "세미나" })).map((p) => p.id)).toEqual(["question"]);
		expect(await client.post.list({ query: "없는 글" })).toEqual([]);
	});
});
