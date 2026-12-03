import { and, avg, count, eq } from "drizzle-orm";
import { type Db, schema } from "../db";
import type { Point } from "../geo";
import { authed } from "../orpc";
import { regionLabel } from "./region";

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

function toProfile(profile: Awaited<ReturnType<typeof findProfile>>) {
	return {
		id: profile.id,
		nickname: profile.nickname,
		place: { name: profile.placeName, lat: profile.placeLat, lng: profile.placeLng },
	};
}

export const profileRouter = {
	me: authed.profile.me.handler(async ({ context }) =>
		toProfile(await findProfile(context.db, context.userId)),
	),

	/** 고른 지역 안 시설들의 평균 위치를 내 장소로 삼습니다. */
	updatePlace: authed.profile.updatePlace.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const { facilities: f } = schema;
		const [center] = await db
			.select({ lat: avg(f.lat).mapWith(Number), lng: avg(f.lng).mapWith(Number), n: count() })
			.from(f)
			.where(
				and(
					eq(f.active, true),
					eq(f.sido, input.sido),
					eq(f.sigungu, input.sigungu),
					input.dong ? eq(f.dong, input.dong) : undefined,
				),
			);
		if (!center || center.n === 0) throw errors.NOT_FOUND();

		const label = await regionLabel(db, input.sido, input.sigungu);
		await db
			.update(profiles)
			.set({
				placeName: input.dong ? `${label} ${input.dong}` : label,
				placeLat: center.lat,
				placeLng: center.lng,
			})
			.where(eq(profiles.id, userId));
		return toProfile(await findProfile(db, userId));
	}),
};
