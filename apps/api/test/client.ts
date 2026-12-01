import path from "node:path";
import type { Contract } from "@app/contract";
import { PGlite } from "@electric-sql/pglite";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { createApp } from "../src/app";
import { type Db, schema } from "../src/db";

// 테스트 파일마다 메모리 Postgres(PGlite)를 하나씩 받고, 운영과 같은
// 마이그레이션을 적용합니다. Supabase가 가진 auth.users는 가입 트리거가
// 쓰는 칸만 흉내 냅니다.
const pg = new PGlite();
await pg.exec(`
	CREATE SCHEMA auth;
	CREATE TABLE auth.users (
		id uuid PRIMARY KEY,
		raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb
	);
	-- RLS 정책이 쓰는 것들. 테스트는 API(모든 권한)로만 읽어서 값은 쓰이지 않습니다.
	CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
	CREATE ROLE authenticated;
`);

/** 테스트 데이터를 직접 넣을 때 쓰는 DB. */
export const db: Db = drizzle(pg, { schema });
await migrate(db as Parameters<typeof migrate>[0], {
	migrationsFolder: path.join(import.meta.dirname, "../migrations"),
});

/**
 * 가짜 AI. 테스트에서 `fakeAi.respond`를 바꿔 원하는 응답(또는 throw)을 정하고,
 * `fakeAi.prompts`로 AI가 받은 프롬프트를 확인합니다.
 */
export const fakeAi = {
	respond: (_prompt: string): unknown => ({ picks: [] }),
	prompts: [] as string[],
};

/** 토큰 검증 대신 Bearer 값을 그대로 사용자 id로 씁니다. */
/** 가짜 사진 저장소. 올린 파일은 `fakeStorage.files`에 쌓이고, 주소는 "signed://경로"입니다. */
export const fakeStorage = {
	files: new Map<string, { size: number; contentType: string }>(),
};

export const app = createApp({
	connect: () => ({ db }),
	verifyToken: async (token) => token,
	ai: () => ({
		generateJson: async (prompt) => {
			fakeAi.prompts.push(prompt);
			return fakeAi.respond(prompt);
		},
	}),
	storage: () => ({
		upload: async (path, file, contentType) => {
			fakeStorage.files.set(path, { size: file.size, contentType });
		},
		signedUrls: async (paths) => new Map(paths.map((p) => [p, `signed://${p}`])),
	}),
});

export const testEnv = {} as Env;

/** apps/web과 같은 타입이 있는 클라이언트. `userId`를 주면 그 사람으로 로그인한 상태입니다. */
export function clientAs(userId: string | null): ContractRouterClient<Contract> {
	return createORPCClient(
		new RPCLink({
			url: "http://test.local/api/rpc",
			headers: userId ? { Authorization: `Bearer ${userId}` } : {},
			fetch: async (request) => app.fetch(request, testEnv),
		}),
	);
}

/** Supabase 가입과 같은 경로로 사용자를 만듭니다(트리거가 프로필을 만듦). */
export async function createUser(nickname: string): Promise<string> {
	const id = crypto.randomUUID();
	await db.execute(
		sql`INSERT INTO auth.users (id, raw_user_meta_data) VALUES (${id}, ${JSON.stringify({ nickname })}::jsonb)`,
	);
	return id;
}
