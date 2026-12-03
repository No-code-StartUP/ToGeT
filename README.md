# app

공공시설에서 같이 할 이웃을 찾는 모바일 웹. React 19 + Stackflow SPA(`apps/web`),
Hono + oRPC API(`apps/api`, 배포는 Vercel 함수), Supabase(Postgres · Auth · Realtime · Storage),
그리고 둘이 공유하는 타입 계약
(`packages/contract`). Bun 워크스페이스 + Turborepo이고, Biome, Steiger, knip,
테스트를 pre-commit 훅이 강제합니다.

## 빠른 시작

```bash
bun run setup   # 설치, Supabase 마이그레이션, 데모 데이터 시드
bun run dev     # http://localhost:3000  (API 문서: /api/docs)
                # 데모 계정: demo@toget.dev / .dev.vars의 DEMO_PASSWORD
```

`setup` 전에 비밀값 파일(`apps/api/.dev.vars`, `apps/web/.env.local`)이 있어야
합니다. 구조, 명령어, 컨벤션은 [`AGENTS.md`](AGENTS.md)에 있습니다.

## 배포 (Vercel)

프로젝트 하나가 앱(정적 파일)과 API(`/api/*`, 서울 리전 Node 함수)를 함께 제공합니다.
빌드 방법은 `vercel.json`에 있어서 따로 고를 것이 없습니다.

1. Vercel에서 이 GitHub 저장소를 Import합니다. Framework Preset은 **Other**,
   Root Directory는 저장소 루트 그대로 둡니다.
2. Settings → Environment Variables에 넣습니다:
   `DATABASE_URL`(트랜잭션 풀러 6543), `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
   `GEMINI_API_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Deploy. 이후에는 push할 때마다 배포됩니다(main 외 브랜치는 미리보기 주소).
4. Supabase → Authentication → URL Configuration의 Site URL과 Redirect URLs에
   배포 주소(`https://<프로젝트>.vercel.app`)를 넣습니다.

로컬에서 배포 묶음만 확인하려면 `bun run vercel-build`(결과: `.vercel/output`).
