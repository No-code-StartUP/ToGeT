import { env } from "cloudflare:workers";
import type { Contract } from "@app/contract";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import { createDb } from "../src/db";
import app from "../src/index";

// The same typed client apps/web uses, wired straight into the Worker.
export const client: ContractRouterClient<Contract> = createORPCClient(
	new RPCLink({
		url: "http://test.local/api/rpc",
		fetch: async (request) => app.fetch(request, env),
	}),
);

/** 테스트 데이터를 직접 넣을 때 쓰는 DB. */
export const db = createDb(env.DB);
