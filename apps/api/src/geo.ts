import { type SQL, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

export type Point = { lat: number; lng: number };

/**
 * 두 좌표 사이의 직선거리(m)를 Postgres에서 계산하는 식(하버사인).
 * 시설이 수천 곳이라 PostGIS 없이 전부 계산해 정렬해도 충분히 빠릅니다.
 */
export function distanceMetersSql(lat: PgColumn, lng: PgColumn, from: Point): SQL<number> {
	return sql<number>`round(6371000 * 2 * asin(sqrt(
		power(sin(radians(${lat} - ${from.lat}) / 2), 2) +
		cos(radians(${from.lat})) * cos(radians(${lat})) * power(sin(radians(${lng} - ${from.lng}) / 2), 2)
	)))::int`;
}

/** 걷기 속도(분당 m). 직선거리에 길 굽이를 1.3배로 잡습니다. */
const WALK_METERS_PER_MINUTE = 67;
const ROUTE_FACTOR = 1.3;

/** "도보 6분"(1.5km 안쪽) 또는 "3.2km". */
export function describeAccess(distanceMeters: number): string {
	if (distanceMeters < 1500) {
		const minutes = Math.max(
			1,
			Math.ceil((distanceMeters * ROUTE_FACTOR) / WALK_METERS_PER_MINUTE),
		);
		return `도보 ${minutes}분`;
	}
	return `${(distanceMeters / 1000).toFixed(1)}km`;
}

/** 동을 알면 동, 모르면 시군구. 예: "행신동", "고양시 덕양구" */
export function describeArea(place: { dong: string | null; sigungu: string; sido: string }) {
	return place.dong ?? (place.sigungu || place.sido);
}

/** 모임 장소로 보일 이름. 공간 이름에 건물 이름이 없으면 앞에 붙입니다. */
export function facilityLabel(facility: { name: string; venue: string }) {
	return facility.name.includes(facility.venue)
		? facility.name
		: `${facility.venue} ${facility.name}`;
}
