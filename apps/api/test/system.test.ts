import { env } from "cloudflare:workers";
import type { Contract } from "@app/contract";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import { describe, expect, it } from "vitest";
import app from "../src/index";

// The same typed client apps/web uses, wired straight into the Worker.
const client: ContractRouterClient<Contract> = createORPCClient(
	new RPCLink({
		url: "http://test.local/api/rpc",
		fetch: async (request) => app.fetch(request, env),
	}),
);

describe("system API", () => {
	it("answers health over RPC", async () => {
		expect(await client.health()).toEqual({ status: "ok" });
	});

	it("serves the REST endpoint and API docs", async () => {
		const health = await app.request("/api/health", {}, env);
		expect(await health.json()).toEqual({ status: "ok" });

		const docs = await app.request("/api/docs", {}, env);
		expect(docs.status).toBe(200);
	});
});
