import { oc } from "@orpc/contract";
import { z } from "zod";
import { partyCategorySchema, sportSchema } from "./party-category";

/** 모임을 열 수 있는 공공시설. 목록은 내 장소에서 가까운 순서입니다. */
export const facilitySchema = z.object({
	id: z.string(),
	/** 빌리는 공간. 예: "행신도서관 동아리실" */
	name: z.string(),
	/** 그 공간이 있는 건물. 예: "행신도서관" */
	venue: z.string(),
	/** 공공데이터의 시설 유형. 예: "회의실", "배드민턴장" */
	type: z.string(),
	/** 대표 모임 목적. 주차장처럼 모임 장소가 아니면 null(검색으로만 찾음). */
	category: partyCategorySchema.nullable(),
	/** 운동 시설의 종목. 운동이 아니면 null. */
	sport: sportSchema.nullable(),
	/** 건물 사진(데모용, 이미지 검색 썸네일). 없으면 null. */
	photoUrl: z.string().nullable(),
	/** 원본 사진 주소. 사진을 보여줄 때 출처로 링크합니다. */
	photoSource: z.string().nullable(),
	/** 동네 이름. 예: "행신동", 동을 모르면 "고양시 덕양구" */
	area: z.string(),
	address: z.string(),
	/** 내 장소에서 직선거리(m). */
	distanceMeters: z.number().int().min(0),
	/** 거리를 사람이 읽는 말로. 예: "도보 6분", "3.2km" */
	access: z.string(),
	/** 한 번에 쓸 수 있는 최대 인원. 모르면 null. */
	capacity: z.number().int().nullable(),
	/** 요금을 읽는 말로. 예: "무료", "2시간 10,000원", "평일 10,000원 / 주말 12,000원" */
	feeText: z.string(),
	/** 평일·주말 운영 시간. 예: "09:00–18:00" */
	weekdayHours: z.string().nullable(),
	weekendHours: z.string().nullable(),
	/** 예: "매주 월요일, 법정공휴일" */
	closedDays: z.string().nullable(),
	/** 예약·안내 페이지. 대부분 기관 예약 시스템이나 홈페이지 첫 화면입니다. */
	homepage: z.url().nullable(),
	phone: z.string().nullable(),
	/** 예: "인터넷+전화" */
	applyMethod: z.string().nullable(),
	/** 예: "책상+의자+빔프로젝터" */
	amenities: z.string().nullable(),
	/** 관리하는 기관. 예: "고양시청" */
	manager: z.string().nullable(),
	/** 가장 최근 공공데이터에 있으면 true. false면 운영 정보가 오래됐을 수 있습니다. */
	active: z.boolean(),
	/** 후기 별점 평균(소수 한 자리)과 후기 수. 후기가 없으면 null. */
	rating: z.object({ average: z.number(), count: z.number().int().min(1) }).nullable(),
});

export type Facility = z.infer<typeof facilitySchema>;

/** 시설 목록 정렬. distance: 가까운 순, rating: 가까운 후보 중 별점 높은 순(후기 없는 곳은 뒤). */
export const facilitySortSchema = z.enum(["distance", "rating"]);
export type FacilitySort = z.infer<typeof facilitySortSchema>;

export const facilityListInputSchema = z.object({
	category: partyCategorySchema.optional(),
	/** 운동 종목. `category`가 sports일 때 씁니다. */
	sport: sportSchema.optional(),
	/**
	 * 이름·건물·유형·주소에 들어간 글자. "합주", "스터디", "탁구"처럼 목적·종목을 알아볼 수 있는
	 * 말이면 그 목적·종목의 시설도 함께 찾습니다.
	 */
	query: z.string().trim().max(30).optional(),
	/** 내 장소에서 이 거리(km) 안의 시설만. 없으면 전국. */
	radiusKm: z.coerce.number().int().min(1).max(500).optional(),
	// REST(쿼리 문자열)에서도 받을 수 있게 숫자로 바꿉니다.
	limit: z.coerce.number().int().min(1).max(50).default(20),
	/** 이 인원 이상 쓸 수 있는 곳만. 수용 인원을 모르는 곳은 남깁니다. */
	minCapacity: z.coerce.number().int().min(1).optional(),
	sort: facilitySortSchema.default("distance"),
});

export const facilityRecommendInputSchema = z.object({
	category: partyCategorySchema,
	sport: sportSchema.optional(),
	title: z.string().trim().max(60).default(""),
	description: z.string().trim().max(500).default(""),
	/** 모집 인원. 이보다 작은 시설은 후보에서 뺍니다. */
	capacity: z.number().int().min(2).max(20).optional(),
});

export const facilityContract = {
	list: oc
		.route({
			method: "GET",
			path: "/facilities",
			summary: "Nearby facilities",
			tags: ["facilities"],
		})
		.input(facilityListInputSchema)
		.output(z.array(facilitySchema)),
	/**
	 * 모임 내용에 맞는 시설을 AI(Gemini)가 가까운 후보 중에서 골라 이유와 함께 줍니다.
	 * 후보에 없는 시설은 나오지 않습니다. AI를 못 쓰면 AI_UNAVAILABLE입니다.
	 */
	recommend: oc
		.route({
			method: "POST",
			path: "/facilities/recommend",
			summary: "AI facility picks for a party",
			tags: ["facilities"],
		})
		.errors({ AI_UNAVAILABLE: { status: 503, message: "AI recommendation is unavailable" } })
		.input(facilityRecommendInputSchema)
		.output(z.array(z.object({ facility: facilitySchema, reason: z.string() }))),
	get: oc
		.route({
			method: "GET",
			path: "/facilities/{id}",
			summary: "One facility",
			tags: ["facilities"],
		})
		.errors({ NOT_FOUND: { message: "Facility not found" } })
		.input(z.object({ id: z.string() }))
		.output(facilitySchema),
};
