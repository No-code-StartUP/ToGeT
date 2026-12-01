import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { ORPCError, onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import { Hono, type Context as HonoContext } from "hono";
import type { AiClient } from "./ai";
import type { Db } from "./db";
import type { Context } from "./orpc";
import { router } from "./router";
import type { ImageStorage } from "./storage";

/** 앱이 바깥에 기대는 것들. 운영은 `index.ts`, 테스트는 `test/client.ts`가 채웁니다. */
export type AppDeps = {
	/** 요청 하나가 쓸 DB. `close`가 있으면 응답 뒤에 부릅니다. */
	connect: (env: Env) => { db: Db; close?: () => Promise<void> };
	/** Bearer 토큰을 사용자 id로 바꿉니다. 틀린 토큰이면 null. */
	verifyToken: (token: string, env: Env) => Promise<string | null>;
	/** AI 클라이언트. */
	ai: (env: Env) => AiClient;
	/** 채팅 사진 저장소. */
	storage: (env: Env) => ImageStorage;
};

// Log server faults only; expected client errors (400/404…) are just responses.
function logServerError(error: unknown) {
	if (error instanceof ORPCError && error.status < 500) return;
	console.error(error);
}

/** Typed RPC endpoint used by apps/web (`/api/rpc/*`). */
const rpcHandler = new RPCHandler(router, {
	interceptors: [onError(logServerError)],
});

/** The same procedures as plain REST + interactive docs at `/api/docs`. */
const openAPIHandler = new OpenAPIHandler(router, {
	interceptors: [onError(logServerError)],
	plugins: [
		new OpenAPIReferencePlugin({
			schemaConverters: [new ZodToJsonSchemaConverter()],
			docsPath: "/docs",
			specGenerateOptions: {
				info: { title: "ToGeT API", version: "1.0.0" },
				servers: [{ url: "/api" }],
				components: {
					securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } },
				},
				security: [{ bearerAuth: [] }],
			},
		}),
	],
});

type Env_ = { Bindings: Env };

export function createApp(deps: AppDeps) {
	async function withContext(
		c: HonoContext<Env_>,
		handle: (context: Context) => Promise<Response | undefined>,
	) {
		const header = c.req.header("Authorization");
		const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
		const userId = token ? await deps.verifyToken(token, c.env) : null;
		const { db, close } = deps.connect(c.env);
		try {
			return await handle({ db, userId, ai: deps.ai(c.env), storage: deps.storage(c.env) });
		} finally {
			if (close) c.executionCtx.waitUntil(close());
		}
	}

	const app = new Hono<Env_>();

	app.use("/api/rpc/*", async (c, next) => {
		const response = await withContext(c, async (context) => {
			const result = await rpcHandler.handle(c.req.raw, { prefix: "/api/rpc", context });
			return result.matched ? result.response : undefined;
		});
		if (response) return c.newResponse(response.body, response);
		await next();
	});

	app.use("/api/*", async (c, next) => {
		const response = await withContext(c, async (context) => {
			const result = await openAPIHandler.handle(c.req.raw, { prefix: "/api", context });
			return result.matched ? result.response : undefined;
		});
		if (response) return c.newResponse(response.body, response);
		await next();
	});

	return app;
}
