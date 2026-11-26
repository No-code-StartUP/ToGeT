import { env } from "cloudflare:workers";
import type { Contract } from "@app/contract";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { createDb, schema } from "../src/db";
import app from "../src/index";

// The same typed client apps/web uses, wired straight into the Worker.
const client: ContractRouterClient<Contract> = createORPCClient(
	new RPCLink({
		url: "http://test.local/api/rpc",
		fetch: async (request) => app.fetch(request, env),
	}),
);

const base = {
	hostName: "테스터",
	place: "구민체육관",
	startsAt: "2026-11-28T04:00:00.000Z",
	endsAt: "2026-11-28T06:00:00.000Z",
	capacity: 4,
};

beforeAll(async () => {
	await createDb(env.DB)
		.insert(schema.parties)
		.values([
			{
				...base,
				id: "older",
				title: "배드민턴",
				category: "sports",
				tags: ["초보 환영"],
				createdAt: "2026-11-24T00:00:00.000Z",
			},
			{
				...base,
				id: "newer",
				title: "토익 스터디",
				category: "study",
				tags: [],
				createdAt: "2026-11-24T01:00:00.000Z",
			},
		]);
});

describe("party API", () => {
	it("lists parties newest first with tags parsed", async () => {
		const list = await client.party.list({});
		expect(list.map((p) => p.id)).toEqual(["newer", "older"]);
		expect(list[1]).toMatchObject({ tags: ["초보 환영"], memberCount: 1 });
	});

	it("filters by category", async () => {
		const list = await client.party.list({ category: "sports" });
		expect(list.map((p) => p.id)).toEqual(["older"]);
	});
});
