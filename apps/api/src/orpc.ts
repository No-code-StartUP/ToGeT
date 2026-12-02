import { contract } from "@app/contract";
import { implement, ORPCError } from "@orpc/server";
import type { AiClient } from "./ai";
import type { Db } from "./db";
import type { ImageStorage } from "./storage";

export type Context = {
	db: Db;
	/** Authorization 헤더의 Supabase 토큰을 검증한 사용자 id. 없거나 틀리면 null. */
	userId: string | null;
	/** 구조화된 JSON을 돌려주는 AI(운영은 Gemini). */
	ai: AiClient;
	/** 채팅 사진 저장소(운영은 Supabase Storage). */
	storage: ImageStorage;
};

/** Contract-bound procedure builder. Every router implements a slice of it. */
export const os = implement(contract).$context<Context>();

/**
 * 로그인이 필요한 프로시저의 빌더. 사용자가 없으면 401(UNAUTHORIZED)이고,
 * 핸들러에서는 `context.userId`가 항상 문자열입니다.
 */
export const authed = os.use(({ context, next }) => {
	if (!context.userId) throw new ORPCError("UNAUTHORIZED", { message: "로그인이 필요해요" });
	return next({ context: { userId: context.userId } });
});
