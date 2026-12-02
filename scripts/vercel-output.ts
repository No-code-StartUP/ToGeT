// Vercel 배포 묶음을 만듭니다(Build Output API v3): `bun run vercel-build`가 웹을 빌드한 뒤 부릅니다.
//   .vercel/output/static/            apps/web 빌드 결과(SPA)
//   .vercel/output/functions/api.func/ apps/api를 하나로 묶은 Node.js 함수(서울 리전)
//   .vercel/output/config.json        /api/* → 함수, 나머지 → 정적 파일, 없으면 index.html
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const out = path.join(root, ".vercel/output");
const webDist = path.join(root, "apps/web/dist");
const fn = path.join(out, "functions/api.func");

if (!existsSync(path.join(webDist, "index.html"))) {
	throw new Error("apps/web/dist가 없어요. 먼저 웹을 빌드하세요(bun run vercel-build).");
}

rmSync(out, { recursive: true, force: true });
cpSync(webDist, path.join(out, "static"), { recursive: true });

mkdirSync(fn, { recursive: true });
const result = await Bun.build({
	entrypoints: [path.join(root, "apps/api/src/index.ts")],
	outdir: fn,
	naming: "index.mjs",
	target: "node",
	format: "esm",
	minify: true,
});
if (!result.success) {
	for (const log of result.logs) console.error(log);
	throw new Error("API 함수를 묶지 못했어요");
}

const json = (file: string, value: unknown) =>
	writeFileSync(file, `${JSON.stringify(value, null, "\t")}\n`);

json(path.join(fn, ".vc-config.json"), {
	runtime: "nodejs22.x",
	handler: "index.mjs",
	launcherType: "Nodejs",
	shouldAddHelpers: false,
	supportsResponseStreaming: true,
	// Supabase(ap-northeast-2, 서울)와 같은 곳에서 돌려 DB 왕복을 줄입니다.
	regions: ["icn1"],
	maxDuration: 30,
});

json(path.join(out, "config.json"), {
	version: 3,
	routes: [
		// 함수는 원래 주소(/api/rpc/...)를 그대로 받아 Hono가 라우팅합니다.
		{ src: "^/api(?:/.*)?$", dest: "/api" },
		{ handle: "filesystem" },
		{ src: "^/(?!api/).*", dest: "/index.html" },
	],
});

const kb = (bytes: number) => `${Math.round(bytes / 1024)}KB`;
console.log(
	`Vercel 묶음 완료: static + api 함수(${result.outputs.map((o) => kb(o.size)).join(", ")}) → .vercel/output`,
);
