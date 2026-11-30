import { eq } from "drizzle-orm";
import { schema } from "../db";
import { authed } from "../orpc";

const { profiles } = schema;

export const profileRouter = {
	me: authed.profile.me.handler(async ({ context }) => {
		const [profile] = await context.db
			.select({ id: profiles.id, nickname: profiles.nickname })
			.from(profiles)
			.where(eq(profiles.id, context.userId));
		// 가입 트리거가 프로필을 만들지 못한 경우: 로그인은 됐지만 서비스 사용자로 등록되지 않았습니다.
		if (!profile) throw new Error(`Profile missing for user ${context.userId}`);
		return profile;
	}),
};
