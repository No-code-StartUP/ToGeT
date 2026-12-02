import { z } from "zod";

/**
 * 빌드할 때 들어가는 공개 환경 변수(`apps/web/.env.local`). 브라우저에 그대로
 * 노출되므로 publishable 키만 둡니다. secret 키는 apps/api의 .dev.vars에만 둡니다.
 */
const envSchema = z.object({
	VITE_SUPABASE_URL: z.url(),
	VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

const parsed = envSchema.safeParse(import.meta.env);
if (!parsed.success) {
	throw new Error(
		`apps/web/.env.local의 환경 변수가 비어 있거나 틀렸어요: ${parsed.error.issues
			.map((issue) => issue.path.join("."))
			.join(", ")}`,
	);
}

export const env = parsed.data;
