import { eq } from "drizzle-orm";
import { type Db, schema } from "../db";
import type { Point } from "../geo";
import { authed } from "../orpc";

const { profiles } = schema;

async function findProfile(db: Db, userId: string) {
	const [profile] = await db
		.select({
			id: profiles.id,
			nickname: profiles.nickname,
			placeName: profiles.placeName,
			placeLat: profiles.placeLat,
			placeLng: profiles.placeLng,
		})
		.from(profiles)
		.where(eq(profiles.id, userId));
	// 가입 트리거가 프로필을 만들지 못한 경우: 로그인은 됐지만 서비스 사용자로 등록되지 않았습니다.
	if (!profile) throw new Error(`Profile missing for user ${userId}`);
	return profile;
}

/** 가까운 시설을 고르는 기준점(내 장소). */
export async function myPlace(db: Db, userId: string): Promise<Point> {
	const profile = await findProfile(db, userId);
	return { lat: profile.placeLat, lng: profile.placeLng };
}

export const profileRouter = {
	me: authed.profile.me.handler(async ({ context }) => {
		const profile = await findProfile(context.db, context.userId);
		return {
			id: profile.id,
			nickname: profile.nickname,
			place: { name: profile.placeName, lat: profile.placeLat, lng: profile.placeLng },
		};
	}),
};
