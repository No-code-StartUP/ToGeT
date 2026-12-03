// 데모용: 시설 건물마다 네이버 이미지 검색(NAVER API HUB) 결과 썸네일을 붙입니다.
// `bun run db:fetch-photos` (사진 없는 건물만), `-- --region=고양시`(시·군·구 일부만),
// `-- --force`(이미 있는 사진도 다시). 사진 원본 주소를 출처로 함께 저장해 화면에서 링크합니다.
// 한 번 돌릴 때 검색은 최대 `MAX_CALLS`번(기본 500, `-- --max=1000`으로 바꿈)이라, 실수로 돌려도
// 그 이상은 부르지 않습니다. 사진 없는 건물만 고르므로 다시 돌리면 이어서 받습니다.

import { and, eq, isNotNull, isNull, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

const env = (name: string) => {
	const value = process.env[name];
	if (!value) throw new Error(`${name}이(가) .dev.vars에 없어요`);
	return value;
};
const arg = (name: string) =>
	process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? undefined;
const force = process.argv.includes("--force");
const region = arg("region");
const MAX_CALLS = Number(arg("max") ?? 500);

const NAVER_ID = env("NAVER_CLIENT_ID");
const NAVER_SECRET = env("NAVER_CLIENT_SECRET");
const client = postgres(env("DIRECT_DATABASE_URL"), { max: 1 });
const db = drizzle(client, { schema });
const f = schema.facilities;

type ImageItem = { thumbnail: string; link: string; sizewidth: string; sizeheight: string };

/** "고양시 덕양구" → "고양시", 검색어를 짧고 정확하게. */
const cityOf = (sigungu: string) => sigungu.split(" ")[0] ?? sigungu;

async function searchImage(query: string): Promise<ImageItem | null> {
	const url = `https://naverapihub.apigw.ntruss.com/search/v1/image?display=5&query=${encodeURIComponent(query)}`;
	const res = await fetch(url, {
		headers: { "X-NCP-APIGW-API-KEY-ID": NAVER_ID, "X-NCP-APIGW-API-KEY": NAVER_SECRET },
	});
	if (!res.ok) throw new Error(`네이버 이미지 검색 실패 ${res.status}: ${await res.text()}`);
	const { items } = (await res.json()) as { items: ImageItem[] };
	// 가로 사진(건물 외관일 가능성이 큼)을 먼저.
	return items.find((d) => Number(d.sizewidth) >= Number(d.sizeheight)) ?? items[0] ?? null;
}

const buildings = await db
	.selectDistinct({ venue: f.venue, sigungu: f.sigungu })
	.from(f)
	.where(
		and(
			eq(f.active, true),
			isNotNull(f.category),
			force ? undefined : isNull(f.photoUrl),
			region ? like(f.sigungu, `${region}%`) : undefined,
		),
	);
console.log(`사진을 찾을 건물 ${buildings.length}곳`);

const todo = buildings.slice(0, MAX_CALLS);
if (todo.length < buildings.length) {
	console.log(
		`이번에는 ${todo.length}곳만 찾습니다(최대 ${MAX_CALLS}번). 나머지는 다시 돌리면 이어서 받아요.`,
	);
}

let found = 0;
for (const [i, { venue, sigungu }] of todo.entries()) {
	const image = await searchImage(`${cityOf(sigungu)} ${venue}`);
	if (image) {
		found++;
		await db
			.update(f)
			.set({ photoUrl: image.thumbnail, photoSource: image.link })
			.where(and(eq(f.venue, venue), eq(f.sigungu, sigungu)));
	}
	if ((i + 1) % 50 === 0) console.log(`${i + 1}/${todo.length}…`);
}
console.log(`사진을 붙인 건물 ${found}/${todo.length}곳`);
await client.end();
