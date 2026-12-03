import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/** 드라이버(postgres.js, 테스트의 PGlite)와 상관없이 쓰는 DB 타입. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * Supabase Postgres 연결. 서버 프로세스(Vercel 함수 인스턴스) 하나가 작은 연결 묶음을
 * 재사용합니다. 트랜잭션 풀러(6543)라서 prepared statement는 끕니다.
 *
 * `max_pipeline: 1`: 연결이 모두 바쁘면 postgres.js는 남은 쿼리를 쓰고 있는 연결에 겹쳐
 * 보내는데(pipelining), Supabase 트랜잭션 풀러는 이걸 처리하지 못해 쿼리가 영원히 멈춥니다.
 * 동시 쿼리가 연결 수(3)를 넘으면 요청이 걸리던 원인이라, 겹치지 않고 기다리게 합니다.
 */
export function createDb(url: string): Db {
	const client = postgres(url, { prepare: false, max: 3, max_pipeline: 1, idle_timeout: 20 });
	return drizzle(client, { schema });
}

export { schema };
