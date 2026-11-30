import { safe } from "@orpc/client";
import { describe, expect, it } from "vitest";
import { app, clientAs, createUser, testEnv } from "./client";

describe("system API", () => {
	it("answers health over RPC without logging in", async () => {
		expect(await clientAs(null).health()).toEqual({ status: "ok" });
	});

	it("serves the REST endpoint and API docs", async () => {
		const health = await app.request("/api/health", {}, testEnv);
		expect(await health.json()).toEqual({ status: "ok" });

		const docs = await app.request("/api/docs", {}, testEnv);
		expect(docs.status).toBe(200);
	});
});

describe("auth", () => {
	it("rejects app procedures without a valid token (401)", async () => {
		const [error] = await safe(clientAs(null).party.list({}));
		expect(error).toMatchObject({ code: "UNAUTHORIZED", status: 401 });

		const rest = await app.request(
			"/api/parties",
			{ method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" },
			testEnv,
		);
		expect(rest.status).toBe(401);
	});

	it("creates a profile with the sign-up nickname and returns it as me", async () => {
		const id = await createUser("주말랠리");
		expect(await clientAs(id).profile.me()).toEqual({
			id,
			nickname: "주말랠리",
			place: { name: "고양시 덕양구 행신동", lat: 37.6304, lng: 126.8378 },
		});
	});

	it("falls back to a generated nickname when none was given", async () => {
		const id = await createUser("  ");
		const me = await clientAs(id).profile.me();
		expect(me.nickname).toBe(`이웃${id.slice(0, 4)}`);
	});
});
