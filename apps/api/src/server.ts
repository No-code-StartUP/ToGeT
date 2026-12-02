import { getRequestListener } from "@hono/node-server";
import { geminiClient } from "./ai";
import { createApp } from "./app";
import { verifySupabaseToken } from "./auth";
import { createDb } from "./db";
import { readServerEnv } from "./env";
import { supabaseImageStorage } from "./storage";

/** 운영·개발 서버의 앱. 환경 변수는 처음 한 번 읽고, DB 연결은 재사용합니다. */
function createServerApp() {
	const env = readServerEnv();
	return createApp({
		db: createDb(env.DATABASE_URL),
		verifyToken: (token) => verifySupabaseToken(token, env.SUPABASE_URL),
		ai: geminiClient(env.GEMINI_API_KEY),
		storage: supabaseImageStorage(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY),
	});
}

/** Node `http` 요청 처리기(Vercel 함수와 로컬 개발 서버가 씁니다). */
export function createRequestListener() {
	return getRequestListener(createServerApp().fetch);
}
