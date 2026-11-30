import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/** 드라이버(postgres.js, 테스트의 PGlite)와 상관없이 쓰는 DB 타입. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * 요청 하나가 쓰는 Supabase Postgres 연결. Workers는 요청 사이에 소켓을
 * 나눠 쓸 수 없어서 요청마다 열고, 응답 뒤에 `close`로 닫습니다.
 * 트랜잭션 풀러(6543)라서 prepared statement는 끕니다.
 */
export function connectDb(url: string): { db: Db; close: () => Promise<void> } {
	const client = postgres(url, { prepare: false, max: 1 });
	return { db: drizzle(client, { schema }), close: () => client.end({ timeout: 5 }) };
}

export { schema };
