import { createRemoteJWKSet, jwtVerify } from "jose";

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/**
 * Supabase Auth가 발급한 access token을 프로젝트 공개키(JWKS)로 검증하고
 * 사용자 id(`sub`)를 돌려줍니다. 검증에 실패하면 null입니다.
 */
export async function verifySupabaseToken(
	token: string,
	supabaseUrl: string,
): Promise<string | null> {
	const issuer = `${supabaseUrl}/auth/v1`;
	let keys = keySets.get(issuer);
	if (!keys) {
		keys = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
		keySets.set(issuer, keys);
	}
	try {
		const { payload } = await jwtVerify(token, keys, { issuer, audience: "authenticated" });
		return typeof payload.sub === "string" ? payload.sub : null;
	} catch {
		return null;
	}
}
