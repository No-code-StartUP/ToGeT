import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";

let meId: string;

beforeAll(async () => {
	meId = await createUser("나");
	await db.insert(schema.facilities).values([
		{
			id: "far",
			name: "먼 체육관",
			category: "sports",
			area: "행신동",
			access: "도보 12분",
			rank: 2,
		},
		{
			id: "near",
			name: "가까운 체육관",
			category: "sports",
			area: "행신동",
			access: "도보 6분",
			rank: 1,
		},
		{
			id: "library",
			name: "도서관",
			category: "study",
			area: "행신동",
			access: "도보 8분",
			rank: 1,
		},
	]);
});

describe("facility API", () => {
	it("lists facilities of a category nearest first", async () => {
		const list = await clientAs(meId).facility.list({ category: "sports" });
		expect(list.map((f) => f.id)).toEqual(["near", "far"]);
		expect(list[0]).toEqual({
			id: "near",
			name: "가까운 체육관",
			category: "sports",
			area: "행신동",
			access: "도보 6분",
			feature: null,
		});
	});
});
