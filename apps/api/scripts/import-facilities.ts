// 공공시설 데이터를 Supabase에 적재합니다: `bun run db:import-facilities [엑셀 경로]`.
// 원본은 data.go.kr "전국공공시설개방정보표준데이터"(15013117)입니다.
// - 기본: .dev.vars의 DATA_GO_KR_KEY로 Open API에서 전체를 받습니다.
// - 엑셀 경로를 주거나 키가 없으면 엑셀을 씁니다(경로가 없으면 data/ 안의 가장 최근 public-facilities-*.xls).
// 여러 번 돌려도 됩니다. 같은 공간(기관·건물·이름·주소가 같음)은 새 값으로 덮어씁니다.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { eq, inArray, notInArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as XLSX from "xlsx";
import * as schema from "../src/db/schema";
import { fetchFacilityRows } from "./lib/facility-api";
import { type FacilityRow, type RawFacilityRow, toFacilityRow } from "./lib/facility-rows";

const url = process.env.DIRECT_DATABASE_URL;
if (!url) throw new Error("DIRECT_DATABASE_URL이 .dev.vars에 없어요");

const apiKey = process.env.DATA_GO_KR_KEY;
const fileArg = process.argv[2];

function readExcel(file: string): RawFacilityRow[] {
	const workbook = XLSX.read(readFileSync(file));
	const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ""];
	if (!sheet) throw new Error(`${file}에 시트가 없어요`);
	// 첫 줄은 빈 줄이고 둘째 줄이 칸 이름입니다.
	return XLSX.utils.sheet_to_json<RawFacilityRow>(sheet, { range: 1, raw: false, defval: "" });
}

function latestExcel() {
	const dataDir = path.join(import.meta.dirname, "../data");
	const name = readdirSync(dataDir)
		.filter((n) => /^public-facilities-.*\.xlsx?$/.test(n))
		.sort()
		.at(-1);
	if (!name) throw new Error("DATA_GO_KR_KEY도 없고 data/에 공공시설 엑셀도 없어요");
	return path.join(dataDir, name);
}

const source = fileArg || !apiKey ? "엑셀" : "Open API";
const raws =
	fileArg || !apiKey ? readExcel(fileArg ?? latestExcel()) : await fetchFacilityRows(apiKey);
console.log(`${source}에서 ${raws.length}행을 받았어요`);

const byId = new Map<string, FacilityRow>();
let skipped = 0;
for (const raw of raws) {
	const row = await toFacilityRow(raw);
	if (row) byId.set(row.id, row);
	else skipped++;
}
const rows = [...byId.values()];

const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema });
const columns = Object.keys(rows[0] ?? {}).filter((key) => key !== "id");
const toColumn = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const set = Object.fromEntries(columns.map((k) => [k, sql.raw(`excluded."${toColumn(k)}"`)]));

for (let i = 0; i < rows.length; i += 500) {
	await db
		.insert(schema.facilities)
		.values(rows.slice(i, i + 500))
		.onConflictDoUpdate({ target: schema.facilities.id, set });
}
// 이번 원본에 있는 시설만 active. 빠진 시설은 지우지 않고(모임·기록이 가리킬 수 있어서)
// active=false로 두어 추천·검색·지역 고르기에서 뺍니다.
const ids = rows.map((r) => r.id);
await db.update(schema.facilities).set({ active: true }).where(inArray(schema.facilities.id, ids));
await db
	.update(schema.facilities)
	.set({ active: false })
	.where(notInArray(schema.facilities.id, ids));
const [retired] = await db
	.select({ inactive: sql<number>`count(*)::int` })
	.from(schema.facilities)
	.where(eq(schema.facilities.active, false));
const [count] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.facilities);
await client.end();

const uncategorized = rows.filter((r) => r.category === null).length;
console.log(
	[
		`원본 ${raws.length}행 → 적재 ${rows.length}곳`,
		`(좌표·이름 없음 ${skipped}행, 중복 ${raws.length - skipped - rows.length}행 제외)`,
		`목적 미분류 ${uncategorized}곳(검색으로만 찾음)`,
		`DB 전체 ${count?.n ?? "?"}곳`,
		`원본에서 빠진 시설 ${retired?.inactive ?? 0}곳은 active=false`,
	].join(", "),
);
