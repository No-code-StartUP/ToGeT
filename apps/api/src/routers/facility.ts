import { categoryFromText, type PartyCategory, type Sport, sportFromText } from "@app/contract";
import { and, asc, eq, gte, ilike, isNull, lte, or, type SQL, sql } from "drizzle-orm";
import { AiUnavailableError } from "../ai";
import { type Db, schema } from "../db";
import { describeFee } from "../facility-format";
import { describeAccess, describeArea, distanceMetersSql, type Point } from "../geo";
import { authed } from "../orpc";
import { buildPrompt, parsePicks, picksResponseSchema, titleKeywords } from "../recommend";
import { myPlace } from "./profile";

const { facilities: f, reviews } = schema;

/** 별점순으로 볼 때 살펴보는 가까운 시설 수(먼 동네의 별점 높은 곳이 앞에 오지 않게). */
const RATING_POOL = 30;

/**
 * 모집 인원에 비해 지나치게 큰 시설은 뒤로 보냅니다(예: 4명 합주에 300석 극장).
 * 인원의 5배와 30명 중 큰 쪽을 넘으면 "너무 큼". 인원 정보가 없는 시설은 그대로 둡니다.
 */
function tooBigLast(groupSize: number | undefined) {
	if (!groupSize) return [];
	const limit = Math.max(groupSize * 5, 30);
	return [sql`case when ${f.capacity} > ${limit} then 1 else 0 end`];
}

/** AI에게 보여 줄 후보 수. */
const CANDIDATES = 12;
/** 그중 제목 낱말과 이름·유형이 맞는 시설에 먼저 내주는 자리(가까운 20km 안). */
const KEYWORD_CANDIDATES = 6;
const KEYWORD_RADIUS_METERS = 20_000;

const CATEGORY_LABELS: Record<PartyCategory, string> = {
	sports: "운동",
	study: "스터디·회의",
	gathering: "소모임·행사",
	stage: "공연·무대",
	practice: "연습·합주",
	craft: "취미·공방",
	outdoor: "야외·캠핑",
};
const SPORT_LABELS: Record<Sport, string> = {
	badminton: "배드민턴",
	soccer: "축구·풋살",
	tennis: "테니스",
	table_tennis: "탁구",
	basketball: "농구",
	baseball: "야구",
	jokgu: "족구",
	volleyball: "배구",
	golf: "골프·게이트볼",
	swimming: "수영",
	indoor: "체육관·실내 운동",
	other: "기타 운동",
};

/**
 * 후기 하위 쿼리에서 바깥 시설의 id. Drizzle은 표 하나만 고르는 쿼리에서 칸 이름 앞의 표
 * 이름을 떼서(`"id"`), 하위 쿼리 안에서는 reviews.id로 읽힙니다. 그래서 표 이름까지 적습니다.
 */
const facilityIdColumn = sql`${sql.identifier("facilities")}.${sql.identifier("id")}`;

/** 계약의 `Facility`를 만드는 데 필요한 칸들 + 내 장소에서의 거리. */
function selectFacilities(db: Db, from: Point) {
	const distanceMeters = distanceMetersSql(f.lat, f.lng, from);
	const query = db
		.select({
			id: f.id,
			name: f.name,
			venue: f.venue,
			type: f.type,
			category: f.category,
			sport: f.sport,
			sido: f.sido,
			sigungu: f.sigungu,
			dong: f.dong,
			address: f.address,
			distanceMeters,
			capacity: f.capacity,
			isPaid: f.isPaid,
			fee: f.fee,
			feeUnitHours: f.feeUnitHours,
			weekdayHours: f.weekdayHours,
			weekendHours: f.weekendHours,
			closedDays: f.closedDays,
			homepage: f.homepage,
			phone: f.phone,
			applyMethod: f.applyMethod,
			amenities: f.amenities,
			manager: f.manager,
			active: f.active,
			photoUrl: f.photoUrl,
			photoSource: f.photoSource,
			ratingAverage: sql<number | null>`(
				select round(avg(r.rating), 1)::float8 from ${reviews} r where r.facility_id = ${facilityIdColumn}
			)`,
			ratingCount: sql<number>`(
				select count(*)::int from ${reviews} r where r.facility_id = ${facilityIdColumn}
			)`,
		})
		.from(f);
	return { query, distanceMeters };
}

type FacilityRow = Awaited<ReturnType<typeof selectFacilities>["query"]>[number];

function toFacility({
	sido,
	sigungu,
	dong,
	isPaid,
	fee,
	feeUnitHours,
	ratingAverage,
	ratingCount,
	...row
}: FacilityRow) {
	return {
		...row,
		rating:
			ratingCount > 0 && ratingAverage !== null
				? { average: Number(ratingAverage), count: Number(ratingCount) }
				: null,
		area: describeArea({ sido, sigungu, dong }),
		access: describeAccess(row.distanceMeters),
		feeText: describeFee({ isPaid, fee, feeUnitHours }),
	};
}

/** 시설 하나(내 장소에서의 거리 포함). 없으면 null. */
export async function findFacility(db: Db, userId: string, id: string) {
	const place = await myPlace(db, userId);
	const [row] = await selectFacilities(db, place).query.where(eq(f.id, id));
	return row ? toFacility(row) : null;
}

/**
 * AI에게 보여 줄 후보. 제목 낱말("드럼", "합주")이 이름·유형에 들어간 가까운 시설을 먼저 넣고,
 * 남은 자리를 가까운 순서로 채웁니다. 가까운 12곳 밖에 있는 딱 맞는 곳도 AI가 볼 수 있게.
 */
async function recommendCandidates(
	db: Db,
	place: Point,
	fits: SQL | undefined,
	input: { title: string; capacity?: number },
) {
	const keywords = titleKeywords(input.title);
	const byKeyword = async () => {
		if (keywords.length === 0) return [];
		const { query, distanceMeters } = selectFacilities(db, place);
		return query
			.where(
				and(
					fits,
					lte(distanceMeters, KEYWORD_RADIUS_METERS),
					or(
						...keywords.flatMap((k) => [
							ilike(f.name, `%${k}%`),
							ilike(f.venue, `%${k}%`),
							ilike(f.type, `%${k}%`),
						]),
					),
				),
			)
			.orderBy(...tooBigLast(input.capacity), asc(distanceMeters))
			.limit(KEYWORD_CANDIDATES);
	};
	const nearest = () => {
		const { query, distanceMeters } = selectFacilities(db, place);
		return query
			.where(fits)
			.orderBy(...tooBigLast(input.capacity), asc(distanceMeters))
			.limit(CANDIDATES);
	};
	const [matched, near] = await Promise.all([byKeyword(), nearest()]);
	const seen = new Set<string>();
	return [...matched, ...near]
		.filter((row) => !seen.has(row.id) && seen.add(row.id))
		.slice(0, CANDIDATES)
		.map(toFacility);
}

export const facilityRouter = {
	list: authed.facility.list.handler(async ({ context, input }) => {
		const place = await myPlace(context.db, context.userId);
		const { query, distanceMeters } = selectFacilities(context.db, place);
		const pattern = input.query ? `%${input.query.replace(/[\\%_]/g, "")}%` : undefined;
		// "합주"라고 찾으면 이름에 합주가 없어도 연습·합주 시설을, "탁구"면 탁구장을 함께 찾습니다.
		const sportWord = input.query ? sportFromText(input.query) : null;
		const purposeWord = input.query && !sportWord ? categoryFromText(input.query) : null;

		const rows = await query
			.where(
				and(
					// 원본에서 빠진 시설은 추천·검색에 내지 않습니다(상세는 그대로 열림).
					eq(f.active, true),
					input.category ? eq(f.category, input.category) : undefined,
					input.sport ? eq(f.sport, input.sport) : undefined,
					input.minCapacity
						? or(isNull(f.capacity), gte(f.capacity, input.minCapacity))
						: undefined,
					pattern
						? or(
								ilike(f.name, pattern),
								ilike(f.venue, pattern),
								ilike(f.type, pattern),
								ilike(f.address, pattern),
								sportWord ? eq(f.sport, sportWord) : undefined,
								purposeWord ? eq(f.category, purposeWord) : undefined,
							)
						: undefined,
					input.radiusKm ? lte(distanceMeters, input.radiusKm * 1000) : undefined,
				),
			)
			.orderBy(...tooBigLast(input.minCapacity), asc(distanceMeters))
			// 별점순은 가까운 후보를 넉넉히(최소 RATING_POOL곳) 본 뒤 그 안에서 고릅니다.
			.limit(input.sort === "rating" ? Math.max(input.limit, RATING_POOL) : input.limit);
		const list = rows.map(toFacility);
		if (input.sort === "rating") {
			// 후기 없는 곳은 뒤로, 같은 별점이면 가까운 순서(정렬은 안정적)를 그대로 둡니다.
			list.sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0));
		}
		return list.slice(0, input.limit);
	}),

	recommend: authed.facility.recommend.handler(async ({ context, input, errors }) => {
		const place = await myPlace(context.db, context.userId);
		// 종목을 안 골랐으면 글("탁구 칠 분…")에서 짐작해, 다른 종목 시설이 후보에 끼지 않게 합니다.
		const sport =
			input.sport ??
			(input.category === "sports"
				? (sportFromText(`${input.title} ${input.description}`) ?? undefined)
				: undefined);
		const fits = and(
			eq(f.active, true),
			eq(f.category, input.category),
			sport ? eq(f.sport, sport) : undefined,
			input.capacity ? or(isNull(f.capacity), gte(f.capacity, input.capacity)) : undefined,
		);
		const candidates = await recommendCandidates(context.db, place, fits, input);
		if (candidates.length === 0) return [];

		const prompt = buildPrompt(
			{
				categoryLabel: CATEGORY_LABELS[input.category],
				sportLabel: sport ? SPORT_LABELS[sport] : undefined,
				title: input.title,
				description: input.description,
				capacity: input.capacity,
			},
			candidates,
		);
		let raw: unknown;
		try {
			raw = await context.ai.generateJson(prompt, picksResponseSchema);
		} catch (error) {
			if (error instanceof AiUnavailableError) {
				console.warn(error.message);
				throw errors.AI_UNAVAILABLE();
			}
			throw error;
		}
		const picks = parsePicks(raw, new Set(candidates.map((c) => c.id)));
		if (!picks) throw errors.AI_UNAVAILABLE();
		return picks.flatMap(({ id, reason }) => {
			const facility = candidates.find((c) => c.id === id);
			return facility ? [{ facility, reason }] : [];
		});
	}),

	get: authed.facility.get.handler(async ({ context, input, errors }) => {
		const facility = await findFacility(context.db, context.userId, input.id);
		if (!facility) throw errors.NOT_FOUND();
		return facility;
	}),
};
