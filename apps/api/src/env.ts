import { z } from "zod";

/**
 * 서버 비밀값. 로컬은 `.dev.vars`(개발 서버가 읽음), 배포는 Vercel 프로젝트의
 * Environment Variables에 같은 이름으로 넣습니다. 여기서만 `process.env`를 읽습니다.
 */
const serverEnvSchema = z.object({
	/** Supabase 트랜잭션 풀러(6543). */
	DATABASE_URL: z.url(),
	SUPABASE_URL: z.url(),
	SUPABASE_SECRET_KEY: z.string().min(1),
	/** 없으면 AI 추천만 AI_UNAVAILABLE로 답합니다. */
	GEMINI_API_KEY: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function readServerEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
	const parsed = serverEnvSchema.safeParse(source);
	if (!parsed.success) {
		const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
		throw new Error(`서버 환경 변수가 비어 있거나 틀렸어요: ${names}`);
	}
	return parsed.data;
}
