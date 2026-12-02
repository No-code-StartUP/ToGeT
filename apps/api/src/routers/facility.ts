import type { PartyCategory, Sport } from "@app/contract";
import { and, asc, eq, gte, ilike, isNull, or } from "drizzle-orm";
import { AiUnavailableError } from "../ai";
import { type Db, schema } from "../db";
import { describeFee } from "../facility-format";
import { describeAccess, describeArea, distanceMetersSql, type Point } from "../geo";
import { authed } from "../orpc";
import { buildPrompt, parsePicks, picksResponseSchema } from "../recommend";
import { sportFromText } from "../sport";
import { myPlace } from "./profile";

const { facilities: f } = schema;

/** AI에게 보여 줄 가까운 후보 수. */
const CANDIDATES = 12;

const CATEGORY_LABELS: Record<PartyCategory, string> = {
	sports: "운동",
	study: "스터디·회의",
	gathering: "소모임·행사",
	stage: "공연·연습",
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
		})
		.from(f);
	return { query, distanceMeters };
}

type FacilityRow = Awaited<ReturnType<typeof selectFacilities>["query"]>[number];

function toFacility({ sido, sigungu, dong, isPaid, fee, feeUnitHours, ...row }: FacilityRow) {
	return {
		...row,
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

export const facilityRouter = {
	list: authed.facility.list.handler(async ({ context, input }) => {
		const place = await myPlace(context.db, context.userId);
		const { query, distanceMeters } = selectFacilities(context.db, place);
		const pattern = input.query ? `%${input.query.replace(/[\\%_]/g, "")}%` : undefined;

		const rows = await query
			.where(
				and(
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
							)
						: undefined,
				),
			)
			.orderBy(asc(distanceMeters))
			.limit(input.limit);
		return rows.map(toFacility);
	}),

	recommend: authed.facility.recommend.handler(async ({ context, input, errors }) => {
		const place = await myPlace(context.db, context.userId);
		const { query, distanceMeters } = selectFacilities(context.db, place);
		// 종목을 안 골랐으면 글("탁구 칠 분…")에서 짐작해, 다른 종목 시설이 후보에 끼지 않게 합니다.
		const sport =
			input.sport ??
			(input.category === "sports"
				? (sportFromText(`${input.title} ${input.description}`) ?? undefined)
				: undefined);
		const candidates = (
			await query
				.where(
					and(
						eq(f.category, input.category),
						sport ? eq(f.sport, sport) : undefined,
						input.capacity ? or(isNull(f.capacity), gte(f.capacity, input.capacity)) : undefined,
					),
				)
				.orderBy(asc(distanceMeters))
				.limit(CANDIDATES)
		).map(toFacility);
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
