# apps/api

Node에서 도는 Hono입니다(배포는 Vercel 함수, 로컬은 `src/dev.ts`). 모든 엔드포인트는 `@app/contract`를
구현한 oRPC 프로시저이고, 같은 라우터가 두 방식으로 제공됩니다.

- `/api/rpc/*`: 타입이 있는 RPC. `apps/web`이 호출하는 쪽
- `/api/*`: 같은 프로시저를 REST로(경로는 계약의 `.route()`에서), 대화형
  문서는 `/api/docs`

## 구조

파일 목록이 아니라 역할입니다. `routers/`와 `test/` 아래 파일은 도메인에 따라
바뀝니다.

```
src/app.ts           Hono 앱 + RPC/OpenAPI 핸들러. DB·토큰 검증·AI·Storage는 주입받음(AppDeps)
src/env.ts           서버 환경 변수 스키마(zod). `process.env`는 여기서만 읽음
src/server.ts        운영용 조립(Supabase 연결, JWT 검증, Gemini, Storage) → Node 요청 처리기
src/index.ts         Vercel 함수 진입점(default export = 요청 처리기)
src/dev.ts           로컬 개발 서버(:8787, `.dev.vars`를 읽음)
src/auth.ts          Supabase access token을 프로젝트 JWKS로 검증 → 사용자 id
src/orpc.ts          `os`/`authed`: 계약에 묶인 빌더 + 요청 Context (db, userId)
src/router.ts        루트 라우터, 계약 네임스페이스당 키 하나
src/routers/<ns>.ts  계약 네임스페이스당 파일 하나
src/db/schema.ts     Drizzle 테이블(Postgres), DB의 단일 출처
migrations/          생성된 SQL (drizzle-kit) + 직접 쓴 SQL(가입 트리거)
scripts/seed.ts      Supabase에 데모 사용자·데이터 (재)삽입 (실제 시설 기준)
scripts/import-facilities.ts  공공시설 Open API(또는 엑셀) → facilities 적재
scripts/lib/facility-rows.ts  원본 행 정리·목적 분류(순수 함수, 테스트 있음)
data/                공공데이터 원본 엑셀 (data.go.kr 15013117)
src/attendance.ts    출석(노쇼 확정 규칙)과 공개 기록(출석, 시설 수, 받은 칭찬)
src/geo.ts           거리 계산 SQL, "도보 N분" 같은 표시 규칙
test/<ns>.test.ts    Node에서 메모리 Postgres(PGlite)로 도는 Vitest
```

**DB:** Supabase Postgres. 트랜잭션 풀러(`DATABASE_URL`, 6543)에 작은 연결
묶음(최대 3개, prepared statement 끔, 파이프라이닝 끔)을 열어 함수 인스턴스 안에서 재사용합니다(`src/db/index.ts`).
트랜잭션 풀러는 한 연결에 겹쳐 보낸 쿼리를 처리하지 못해서, `max_pipeline: 1`을 빼면 동시 쿼리가
3개를 넘는 요청이 멈춥니다(테스트의 PGlite에서는 재현되지 않음). 모든 테이블에
RLS가 켜져 있고 정책이 없어서, 브라우저의 publishable 키로는 테이블을 직접 읽을
수 없습니다. 데이터는 항상 이 API를 거칩니다.

**공공시설:** data.go.kr의 "전국공공시설개방정보표준데이터"(15013117)를
`bun run db:import-facilities`가 Open API(`scripts/lib/facility-api.ts`, 인증키 `DATA_GO_KR_KEY`)로
1,000건씩 받아 적재합니다. API의 영문 칸 이름을 엑셀 칸 이름으로 바꿔 같은 정리 함수를 씁니다.
키가 없거나 엑셀 경로를 주면 `data/public-facilities-<날짜>.xls`를 씁니다. 동은 지번 주소에서,
없으면 도로명 주소의 읍·면이나 끝의 참고 항목("(매탄동)")에서 뽑습니다. 같은 공간은 덮어쓰고, 원본에서 빠진 시설은 지우지 않습니다
(모임이 가리킬 수 있어서). 시설마다 대표 목적 하나(운동/스터디·회의/소모임·행사/
공연·무대/연습·합주/취미·공방/야외·캠핑, 계약의 `partyCategorySchema`)와 운동이면 종목을
`facility-rows.ts`가 정합니다. 공간 이름(건물 이름을 뗀 것) → 원본 유형 → 건물 이름
순서로 낱말을 봅니다. 요금 칸은 `src/facility-format.ts`가 "2시간 10,000원" 같은
말(`feeText`)로 바꾸고, 홈페이지는 적재할 때 열 수 있는 주소로 정리합니다(대부분 시설별
예약 페이지가 아니라 기관 예약 시스템·홈페이지 첫 화면). 모임 장소가 아닌 곳(주차장·매점 등)은 목적이 null이라 추천에는
안 나오고 검색으로만 찾습니다. 규칙을 바꾸면 `db:import-facilities`를 다시 돌립니다. 가까운 순서는 사용자의
내 장소(`profiles.place_*`, 기본값 행신동)에서 하버사인 직선거리로 SQL에서 정렬합니다.
내 장소는 `profile.updatePlace`로 시설 데이터의 시·군·구(·동)를 고르면 그 지역 시설들의
평균 위치로 바뀝니다(`region` 라우터가 고를 수 있는 지역 목록과, "영통"처럼 동 이름으로 찾은 동네(`searchDongs`)를 줌). 홈 모임 목록은 내
장소에서 20km 안의 시설에서 열리는, 아직 끝나지 않은 모임만 보여줍니다.
시설 검색(`facility.list`의 `query`)은 글자뿐 아니라 `@app/contract`의 `sportFromText`·`categoryFromText`로
알아본 종목·목적("합주" → 연습·합주)의 시설도 찾고, 웹은 먼저 `radiusKm: 20`으로 찾은 뒤 "더 넓게 찾기"로 전국을 봅니다.

**AI 추천:** `facility.recommend`가 목적·종목·인원에 맞는 후보 12곳을 뽑아
(종목을 안 골랐으면 모임 글에서 계약의 `sportFromText`로 짐작해 그 종목만. 제목 낱말이
이름·유형에 들어간 20km 안 시설 최대 6곳을 먼저 넣고 나머지는 가까운 순서, `titleKeywords`)
Gemini(`src/ai.ts`, 모델은 그 파일의 `GEMINI_MODEL`)에게 보여주고, 구조화 출력(JSON)으로
최대 3곳과 이유를 받습니다(`src/recommend.ts`). 응답에서 후보에 없는 id는 버려서 AI가
없는 시설을 지어낼 수 없습니다. 사용자가 쓴 모임 글은 따옴표 안 자료로만 프롬프트에
넣습니다. Gemini가 실패하거나 형식이 틀리면 `AI_UNAVAILABLE`(503)이고, 웹은 거리순 추천을
그대로 씁니다. AI 클라이언트는 `AppDeps.ai`로 주입하고 테스트는 `fakeAi`를 씁니다.

**참여 방식:** 모임은 `join_mode`가 `instant`(자리가 있으면 바로 참여)이거나
`approval`(기본값)입니다. 승인제에서 `party.join`은 `party_requests`에 신청을 만들고(정원을
차지하지 않음) 모임장과 대화방을 열어 한마디를 첫 메시지로 보냅니다. 모임장이
`party.approve`하면 신청을 지우고 `party_members`로 옮기며(모임 행을 잠가 정원 초과를 막음),
`party.reject`하면 `rejected`로 남아 다시 신청할 수 없습니다(`REJECTED`). `party.leave`는
신청 중이면 신청을 거둡니다. 만날 곳(`parties.meeting_point`)은 모임장과 확정된 참여자에게만
줍니다. 그래서 `selectParties`(목록)는 이 칸을 고르지 않고, 상세(`partyDetail`)와 대화방
(`loadRoom`)이 역할을 보고 줍니다. 모임은 이미 시작한 시간으로 열 수 없습니다(계약의 refine).

**채팅:** 대화방은 모임 하나 × 참여하려는 사람 하나(`chat_rooms`)이고, 방에 속한 두 사람
(그 사람과 모임장)만 볼 수 있습니다(`loadRoom`). 실시간은 Supabase Realtime의
`postgres_changes`로, 웹이 "새 메시지 있음" 신호만 받고 내용은 API로 다시 읽습니다.
그래서 `chat_messages`에만 authenticated 읽기 권한과 "방 참여자만" RLS 정책을 둡니다
(migrations 0010, 0011). 다른 테이블은 권한·정책이 없어 브라우저 키로 읽을 수 없습니다.
채팅 사진은 API가 받아(`chat.sendImage`, 10MB 이하 사진만) Supabase Storage의 비공개
`chat-images` 버킷에 `<방 id>/<uuid>.<확장자>`로 올리고, 보여줄 때 하루짜리 서명된 주소를
만듭니다(`src/storage.ts`, 주입: `AppDeps.storage`, 테스트: `fakeStorage`). 버킷은
`bun run db:setup-storage`가 만듭니다.
모임 단체방은 모임마다 하나이고 메시지는 `party_messages`(글만)에 모임 id로 쌓입니다.
모임장과 확정된 참여자만 `chat.group`/`chat.sendGroup`을 쓸 수 있고(아니면 `NOT_FOUND`),
`chat.groups`는 두 명 이상이고 끝난 지 7일이 안 된 내 모임을 줍니다(`src/group-chat.ts`).
실시간 읽기 정책은 migrations 0020의 `is_party_participant`입니다.

**기록과 후기:** 방문 기록(`visits`)은 끝난 모임에서 자동으로 생깁니다. 후기(`reviews`)는
별점 1~5와 한 줄 글이고 **방문 한 번에 하나**입니다(`visit_id` UNIQUE). 외래키가
(방문, 사람, 시설)을 함께 가리켜서 내 방문이 아닌 곳에는 DB가 막고, API는 그 전에
`NOT_VISITED`(403), 이미 남긴 방문이면 `ALREADY_REVIEWED`(409)로 답합니다.
시설의 `active`는 최근 적재한 원본에 있는지이고, false인 시설은 추천·검색·지역 고르기·새 모임에서 뺍니다.
혼자 연 모임(인원 1명)은 방문 기록이 되지 않습니다.

**출석과 평가:** 모임이 끝나고 7일 안에 함께한 사람(모임장·확정된 참여자)끼리
`feedback.submit`으로 칭찬(`praises`), 아쉬운 점(`concerns`, 누구에게도 보여주지 않음),
"안 왔어요"(`no_show`)를 남깁니다(`party_feedback`, 보낸 사람 → 받은 사람마다 한 행).
노쇼는 모임장 1명 또는 참여자 2명이 표시하면 확정되고, 그 모임은 결석이 되며 방문
기록(도장)이 지워지고 다시 생기지 않습니다. 출석 = 끝난 함께한 모임(인원 2명 이상) 중
결석이 아닌 수 / 전체(`src/attendance.ts`). 기록 탭(`record.overview`)은 출석, 시설별 도장
(`stamps`), 받은 칭찬을 주고, 모임장은 신청을 볼 때 손님의 같은 기록(`chat.room`의
`guestRecord`)을, 모임 상세는 참여자마다 출석을 봅니다.

**인증:** 웹이 Supabase Auth로 로그인하고 `Authorization: Bearer <access token>`을
보냅니다. `src/auth.ts`가 서명을 검증해 `context.userId`를 채웁니다. 가입하면
`migrations/0001_auth_profile_trigger.sql`의 트리거가 `profiles`(닉네임)를 만듭니다.
작성자·모임장·기록 주인은 모두 `profiles.id`(= auth 사용자 id)로 이어집니다.

테스트는 `test/client.ts`의 `clientAs(userId)`(그 사람으로 로그인한 타입 있는
클라이언트), `createUser(nickname)`(가입과 같은 경로로 사용자 생성), `db`(데이터를
직접 넣을 때)를 씁니다. 테스트에서는 Bearer 값이 그대로 사용자 id입니다.

**배포:** 루트의 `scripts/vercel-output.ts`가 `src/index.ts`를 파일 하나(`index.mjs`)로
묶어 Vercel Node 함수(서울 `icn1`, 최대 30초)로 만듭니다. 함수 인스턴스 하나가 요청 사이에
DB 연결 묶음을 재사용합니다. 시크릿은 로컬 `.dev.vars`, 배포는 Vercel 프로젝트의
Environment Variables입니다. 이름을 더하면 `src/env.ts`의 스키마와 이 문서를 고치세요.

## 규칙

- **계약 우선.** Hono에 라우트를 직접 추가하지 마세요. `packages/contract`에
  프로시저를 추가한 뒤 `authed.<namespace>.<name>.handler(...)`로 구현합니다
  (로그인 없이 열어야 하는 것만 `os`). 핸들러의 입출력 타입은 계약에서 옵니다.
- **내 것만.** 사람에 딸린 데이터는 항상 `context.userId`로 거릅니다. 남의 것에
  접근하면 존재를 드러내지 않게 `NOT_FOUND`로 답합니다.
- **에러:** 예상되는 실패는 계약에 선언하고(`.errors({ NOT_FOUND: ... })`)
  `errors.NOT_FOUND()`로 던집니다. 그냥 `throw new Error()`는 500이 되고
  로그에 남습니다.
- **DB 변경:** `src/db/schema.ts` 수정 → `bun run db:generate` →
  `migrations/`의 SQL 검토 → `bun run db:migrate`(Supabase에 바로 적용). 이미 적용된
  마이그레이션은 절대 수정하지 말고 새로 생성하세요. 함수·트리거처럼 스키마로
  표현할 수 없는 것은 `bunx drizzle-kit generate --custom --name <이름>`.
  새 테이블은 `.enableRLS()`를 붙입니다.
- **인덱스와 CHECK:** Postgres는 외래키에 인덱스를 만들지 않습니다. 새 조회가 어떤 칸으로
  거르거나 정렬하면(`where`, `orderBy`, 조인 키) `schema.ts`에 `index()`를 함께 추가합니다.
  계약의 enum·범위 규칙(카테고리, 정원 2~20, 별점 1~5, 끝 > 시작)은 `check()`로 DB에도
  걸어 둡니다. enum은 `oneOf(column, xxxSchema.options)`로 계약에서 값을 가져오므로,
  계약에 값을 더하면 `db:generate`가 검사를 바꾸는 마이그레이션을 만듭니다.
- **기존 행이 있는 테이블에 NOT NULL 칸 추가:** 생성된 SQL을 적용 전에 고쳐
  `DEFAULT <값>`으로 채운 뒤 `DROP DEFAULT`합니다(예: `migrations/0015`).
- **외부 서비스는 주입.** 새 외부 서비스는 `AppDeps`에 넣고 `src/server.ts`에서
  조립합니다. 핸들러에서 `process.env`를 읽거나 클라이언트를 직접 만들지 마세요
  (테스트에서 가짜로 바꿀 수 없게 됩니다).
- **테스트:** 새 프로시저마다 `test/`에 테스트를 추가하고 `clientAs(...)`로
  호출합니다. 테스트 파일마다 모든 마이그레이션이 적용된 새 PGlite를 받습니다.
  다른 사람으로는 안 되는 경우(권한)도 함께 테스트합니다.
