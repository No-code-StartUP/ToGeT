# app

AI 에이전트가 코드 대부분을 작성하는 환경에서 빠르게 만들기 위한 풀스택
모노레포 스타터입니다. 모든 선택은 두 가지 원칙을 따릅니다.

1. **라이브러리가 이미 해결한 것은 직접 만들지 않는다.** 폼, 검증, 토스트,
   날짜, 클래스 병합, 서버 상태 캐싱, 접근성 있는 다이얼로그/드롭다운,
   타입이 맞는 API 호출까지 모두 이미 설치된 라이브러리가 있습니다. 새
   유틸리티를 쓰기 전에 [`apps/web/LIBRARIES.md`](apps/web/LIBRARIES.md)를
   확인하세요.
2. **컨벤션은 기억이 아니라 도구로 강제한다.** 폴더 구조(Feature-Sliced
   Design, [`apps/web/ARCHITECTURE.md`](apps/web/ARCHITECTURE.md) 참고), 코드
   스타일(Biome), 미사용 코드(knip), 타입과 테스트를 `pre-commit` 훅
   (`lefthook`)이 검사하고, 위반하면 **커밋이 막힙니다**.

**지금 무엇이 있는지는 문서보다 코드를 믿으세요.** 문서의 파일 목록은
예시입니다.

**문서는 구조와 함께 갱신합니다.** 앱이나 패키지를 추가하거나, 라이브러리를
바꾸거나, 컨벤션을 바꾸면 가장 가까운 `AGENTS.md`/`README.md`를 같은 커밋에서
고치세요. 규칙이 맞지 않게 되면 우회하지 말고 규칙과 lint 설정을 함께
바꾸세요.

## 구조

```
apps/web/            Vite + React 19 SPA (Stackflow, TanStack Query, shadcn, FSD)
apps/api/            Node(Vercel 함수) 위의 Hono, oRPC 라우터, Drizzle + Supabase Postgres
packages/contract/   web과 api가 공유하는 zod 스키마 + oRPC 계약
scripts/             저장소 단위 스크립트(커밋 메시지 검사, Vercel 배포 묶음)
```

**배포는 Vercel 프로젝트 하나**입니다. `vercel.json`이 `bun run vercel-build`를
부르고, `scripts/vercel-output.ts`가 Build Output API 형식으로 웹 빌드(정적 파일)와
`apps/api`를 묶은 Node 함수 하나(서울 리전 `icn1`)를 `.vercel/output`에 만듭니다.
`/api/*`는 함수로, 나머지는 정적 파일(없으면 `index.html`)로 갑니다. 그래서 웹은
어디서든 같은 주소의 `/api`를 부릅니다.

필요하면 `apps/*`나 `packages/*` 아래에 추가하세요(워크스페이스와 Turborepo가
자동으로 인식합니다). 각각 옆에 `AGENTS.md`를 두고, `CLAUDE.md`에는
`@AGENTS.md` 한 줄만 넣습니다.

`packages/contract`가 API의 단일 출처입니다. 여기서 프로시저를 바꾸면
`apps/api`(구현)와 `apps/web`(호출부) 모두 맞출 때까지 타입체크가 실패합니다.
앱별 규칙: [`apps/web/AGENTS.md`](apps/web/AGENTS.md),
[`apps/api/AGENTS.md`](apps/api/AGENTS.md).

## 명령어 (저장소 루트에서 실행)

```bash
bun run setup        # 최초 1회: 설치 + Supabase 마이그레이션 + 시드 데이터 (비밀값 파일 먼저, 아래 참고)
bun run dev          # web :3000, api :8787 (web이 /api를 api로 프록시)
bun run check        # lint + typecheck + arch:lint + test + knip. 완료라고 말하기 전에 실행
bun run build        # web 빌드(타입체크 포함)
bun run vercel-build # web 빌드 + .vercel/output 묶음 (Vercel이 배포 때 부름, 로컬 확인용)
bun run lint:fix     # 포맷/import 순서 자동 수정
bun run db:generate  # apps/api/src/db/schema.ts 변경으로부터 SQL 마이그레이션 생성
bun run db:migrate   # Supabase에 마이그레이션 적용
bun run db:setup-storage      # 채팅 사진용 비공개 Storage 버킷 만들기
bun run db:import-facilities  # 공공시설을 data.go.kr Open API에서 받아 Supabase에 적재 (키가 없으면 apps/api/data 엑셀)
bun run db:seed      # Supabase에 데모 사용자·데이터 (재)삽입 (시설 적재 후)
bun run db:fetch-photos       # 데모용 건물 사진(네이버 이미지 검색 썸네일)을 사진 없는 건물에 붙이기
bun run new:slice -- --layer=<entities|features|widgets|pages> --name=<kebab-case | group/name>
```

### 비밀값 파일 (git에 올리지 않음)

- `apps/api/.dev.vars`: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`(트랜잭션
  풀러 6543), `DIRECT_DATABASE_URL`(세션 풀러 5432, 마이그레이션·시드용),
  `GEMINI_API_KEY`, `DEMO_PASSWORD`(시드의 데모 계정 비밀번호, 시드만 읽음), `NAVER_CLIENT_ID`·`NAVER_CLIENT_SECRET`(NAVER API HUB, `db:fetch-photos`만 읽음), `DATA_GO_KR_KEY`(공공데이터포털 인증키, `db:import-facilities`만 읽음). API가 읽는 이름은 `apps/api/src/env.ts`의 스키마에 있으니, 더하면
  거기도 고치세요.
- `apps/web/.env.local`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
  브라우저에 노출되므로 publishable 키만 둡니다.

배포할 때는 같은 값을 Vercel 프로젝트의 Environment Variables에 넣습니다
(`DIRECT_DATABASE_URL`은 로컬 스크립트용이라 필요 없음). `VITE_*`는 빌드 때 웹에
박히므로 바꾼 뒤에는 다시 배포해야 합니다.

DB는 로컬이 아니라 **Supabase 프로젝트 하나**입니다. `db:migrate`, `db:seed`는 그
프로젝트에 바로 적용됩니다. 데모 계정은 `demo@toget.dev`이고,
비밀번호는 `.dev.vars`의 `DEMO_PASSWORD`입니다(시드가 그 값으로 맞춤, 저장소에 적지 않음).

`bun run check`는 pre-commit 훅과 같은 검사를 저장소 전체에 대해 실행합니다.
통과할지 추측하지 말고, 사소하지 않은 변경 후에는 실행하세요. `bun run dev`
중에는 `http://localhost:3000/api/docs`에서 대화형 API 문서를 볼 수 있습니다.

## 기능을 0 to 1으로

1. **계약:** `packages/contract/src/`에 스키마와 프로시저를 추가합니다(도메인당 파일 하나).
2. **DB(필요하면)와 API:** `apps/api`에서 프로시저와 테스트를 구현합니다.
   절차는 [`apps/api/AGENTS.md`](apps/api/AGENTS.md#규칙)를 참고하세요.
3. **Web:** 해당 FSD 슬라이스 안에서 읽기는 `useQuery(orpc.<path>.queryOptions())`,
   쓰기는 `useMutation(orpc.<path>.mutationOptions())`로 합니다.
4. `bun run check`.

## Git 훅

`lefthook`이 커밋마다 실행됩니다.

- `pre-commit`: `bun run check`와 같은 검사입니다. 단, Biome은 스테이징된
  파일에 `--write`로 실행되고 수정분을 다시 스테이징합니다(`lefthook.yml` 참고).
- `commit-msg`: 첫 줄은 `type: 설명` 형식이어야 합니다(Conventional Commits,
  예: `feat: 로그인 화면 추가`).

훅이 실패하면 보고된 문제를 고치고 다시 커밋하세요. `--no-verify`로 우회하지
마세요.

## 설치 방식

`bunfig.toml`의 `linker = "hoisted"`를 지우거나 `isolated`로 바꾸지 마세요. isolated
방식에서는 Vite 8이 React·React Query를 두 벌 묶어서 화면이 "Invalid hook call",
"No QueryClient set"으로 깨집니다. 설치 방식을 바꾼 뒤에는 모든 `node_modules`와
`apps/web/node_modules/.vite`를 지우고 `bun install`부터 다시 하세요.

## 알아둘 lint 규칙

- `apps/*/src/**`와 `packages/*/src/**`는 **named export만** 쓰고
  (`noDefaultExport`) **파일명은 kebab-case**입니다. 유일한 예외는 Vercel
  함수 진입점이라 default export(Node 요청 처리기)가 필요한 `apps/api/src/index.ts`입니다.
- `knip`은 미사용 파일과 의존성이 있으면 실패합니다. 미사용 export는 경고일
  뿐이고, "Remove from ignoreDependencies" 설정 힌트도 실패가 아닙니다.

## 더 볼 문서

- [`apps/web/ARCHITECTURE.md`](apps/web/ARCHITECTURE.md): Feature-Sliced Design 레이어와 import 규칙
- [`apps/web/LIBRARIES.md`](apps/web/LIBRARIES.md): 설치된 것과 필요할 때 추가할 것
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md): 표와 관계, 계산하는 값, 누가 무엇을 볼 수 있는지
- [`AI_SKILLS.md`](AI_SKILLS.md): 이 저장소에 연결된 에이전트 스킬
