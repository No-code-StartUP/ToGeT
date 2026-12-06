import { and, asc, count, desc, eq, ilike, isNotNull, ne, sql } from "drizzle-orm";
import { type Db, schema } from "../db";
import { authed } from "../orpc";

const { facilities: f } = schema;

/** "서울특별시" → "서울", "경기도" → "경기", "전북특별자치도" → "전북" */
export function shortSido(sido: string) {
	return sido.replace(/(특별자치시|특별자치도|특별시|광역시|통합특별시|도)$/, "");
}

/** 같은 시·군·구 이름이 여러 시도에 있으면(예: 중구) 시도를 앞에 붙입니다. */
async function ambiguousSigungus(db: Db) {
	const rows = await db
		.select({ sigungu: f.sigungu })
		.from(f)
		.groupBy(f.sigungu)
		.having(sql`count(distinct ${f.sido}) > 1`);
	return new Set(rows.map((r) => r.sigungu));
}

export async function regionLabel(db: Db, sido: string, sigungu: string) {
	const ambiguous = await ambiguousSigungus(db);
	return ambiguous.has(sigungu) ? `${shortSido(sido)} ${sigungu}` : sigungu;
}

export const regionRouter = {
	sigungus: authed.region.sigungus.handler(async ({ context }) => {
		const [rows, ambiguous] = await Promise.all([
			context.db
				.select({ sido: f.sido, sigungu: f.sigungu, facilityCount: count() })
				.from(f)
				.where(and(ne(f.sigungu, ""), eq(f.active, true)))
				.groupBy(f.sido, f.sigungu)
				.orderBy(asc(f.sido), asc(f.sigungu)),
			ambiguousSigungus(context.db),
		]);
		return rows.map((row) => ({
			...row,
			label: ambiguous.has(row.sigungu) ? `${shortSido(row.sido)} ${row.sigungu}` : row.sigungu,
		}));
	}),

	dongs: authed.region.dongs.handler(({ context, input }) =>
		context.db
			.select({ dong: sql<string>`${f.dong}`, facilityCount: count() })
			.from(f)
			.where(
				and(
					eq(f.sido, input.sido),
					eq(f.sigungu, input.sigungu),
					isNotNull(f.dong),
					eq(f.active, true),
				),
			)
			.groupBy(f.dong)
			.orderBy(asc(f.dong)),
	),

	searchDongs: authed.region.searchDongs.handler(async ({ context, input }) => {
		const pattern = `%${input.query.replace(/[\\%_]/g, "")}%`;
		const [rows, ambiguous] = await Promise.all([
			context.db
				.select({
					sido: f.sido,
					sigungu: f.sigungu,
					dong: sql<string>`${f.dong}`,
					facilityCount: count(),
				})
				.from(f)
				.where(and(ilike(f.dong, pattern), ne(f.sigungu, ""), eq(f.active, true)))
				.groupBy(f.sido, f.sigungu, f.dong)
				.orderBy(desc(count()), asc(f.dong))
				.limit(20),
			ambiguousSigungus(context.db),
		]);
		return rows.map((row) => ({
			...row,
			label: ambiguous.has(row.sigungu) ? `${shortSido(row.sido)} ${row.sigungu}` : row.sigungu,
		}));
	}),
};
