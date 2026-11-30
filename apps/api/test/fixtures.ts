import type { PartyCategory } from "@app/contract";
import { schema } from "../src/db";
import { db } from "./client";

/** 행신동(사용자 기본 내 장소) 근처 좌표에서 시작하는 테스트 시설. */
export async function insertFacility(
	id: string,
	overrides: Partial<typeof schema.facilities.$inferInsert> & {
		category?: PartyCategory | null;
	} = {},
) {
	await db.insert(schema.facilities).values({
		id,
		name: `${id} 공간`,
		venue: `${id} 건물`,
		type: "다목적실",
		category: "sports",
		sport: "other",
		sido: "경기도",
		sigungu: "고양시 덕양구",
		dong: "행신동",
		address: "경기도 고양시 덕양구 행신로 1",
		lat: 37.6304,
		lng: 126.8378,
		isPaid: false,
		...overrides,
	});
}
