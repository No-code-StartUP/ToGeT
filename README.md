# app

공공시설에서 같이 할 이웃을 찾는 모바일 웹. React 19 + Stackflow SPA(`apps/web`),
Cloudflare Workers 위의 Hono + oRPC API(`apps/api`), Supabase(Postgres · Auth),
그리고 둘이 공유하는 타입 계약
(`packages/contract`). Bun 워크스페이스 + Turborepo이고, Biome, Steiger, knip,
테스트를 pre-commit 훅이 강제합니다.

## 빠른 시작

```bash
bun run setup   # 설치, Supabase 마이그레이션, 데모 데이터 시드
bun run dev     # http://localhost:3000  (API 문서: /api/docs)
                # 데모 계정: demo@toget.dev / toget-demo-1234
```

Cloudflare에 배포(Worker 하나가 앱과 API를 함께 제공):

```bash
bunx wrangler login   # 최초 1회
bun run deploy        # Worker `toget` (apps/api/wrangler.jsonc)
```

`setup` 전에 비밀값 파일(`apps/api/.dev.vars`, `apps/web/.env.local`)이 있어야
합니다. 배포 전에는 같은 값을 `wrangler secret put`으로 등록하세요. 구조, 명령어,
컨벤션은 [`AGENTS.md`](AGENTS.md)에 있습니다.
