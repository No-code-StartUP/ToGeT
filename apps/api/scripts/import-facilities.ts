// 공공시설 데이터를 Supabase에 적재합니다: `bun run db:import-facilities [엑셀 경로]`.
// 경로를 안 주면 data/ 안의 가장 최근 public-facilities-*.xls를 씁니다. 원본은
// data.go.kr "전국공공시설개방정보표준데이터"(15013117)에서 내려받은 엑셀 그대로입니다.
// 여러 번 돌려도 됩니다. 같은 공간(기관·건물·이름·주소가 같음)은 새 값으로 덮어씁니다.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as XLSX from "xlsx";
import * as schema from "../src/db/schema";
import { type FacilityRow, type RawFacilityRow, toFacilityRow } from "./lib/facility-rows";

const dataDir = path.join(import.meta.dirname, "../data");
const file =
	process.argv[2] ??
	path.join(
		dataDir,
		readdirSync(dataDir)
			.filter((name) => /^public-facilities-.*\.xlsx?$/.test(name))
			.sort()
			.at(-1) ?? "",
	);

const url = process.env.DIRECT_DATABASE_URL;
if (!url) throw new Error("DIRECT_DATABASE_URL이 .dev.vars에 없어요");

const workbook = XLSX.read(readFileSync(file));
const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ""];
if (!sheet) throw new Error(`${file}에 시트가 없어요`);
// 첫 줄은 빈 줄이고 둘째 줄이 칸 이름입니다.
const raws = XLSX.utils.sheet_to_json<RawFacilityRow>(sheet, { range: 1, raw: false, defval: "" });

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
const [count] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.facilities);
await client.end();

const uncategorized = rows.filter((r) => r.categories.length === 0).length;
console.log(
	[
		`원본 ${raws.length}행 → 적재 ${rows.length}곳`,
		`(좌표·이름 없음 ${skipped}행, 중복 ${raws.length - skipped - rows.length}행 제외)`,
		`목적 미분류 ${uncategorized}곳(검색으로만 찾음)`,
		`DB 전체 ${count?.n ?? "?"}곳`,
	].join(", "),
);
