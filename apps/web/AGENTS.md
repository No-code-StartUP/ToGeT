# apps/web

Feature-Sliced Design으로 구성한 Vite + React 19 SPA입니다. 레이어와 import
규칙은 [`ARCHITECTURE.md`](ARCHITECTURE.md), 세그먼트는 각 레이어의
`README.md`에 있습니다. 헬퍼를 쓰기 전에 [`LIBRARIES.md`](LIBRARIES.md)를
확인하세요. 화면을 그리거나 고치기 전에 [`DESIGN.md`](DESIGN.md)(색, 글자,
간격, 컴포넌트 규칙)를 읽으세요.

- **로그인**은 Supabase Auth(이메일)입니다. `app/providers/session-gate.tsx`가
  로그인 전에는 `pages/auth`를, 로그인 후에는 Stackflow를 보여줍니다. 세션 상태와
  내 id는 `entities/session`(`useSessionStore`, `useMyId`, `useMeQuery`)에서 읽습니다.
  `supabase` 클라이언트는 인증과 채팅 실시간 신호(`entities/chat`의 `useChatRealtime`)에만
  쓰고, 앱 데이터는 항상 `orpc`로 API를 거칩니다(`shared/api/client.ts`가 토큰을 붙임).
  Realtime으로 받은 내용을 화면에 직접 쓰지 말고 쿼리를 다시 불러오세요.
- **화면**은 Stackflow 액티비티입니다. `pages` 슬라이스로 만들고
  `src/app/stackflow/`에 등록합니다(`src/app/README.md` 참고).
- **데이터**는 `src/shared/api`의 `orpc`로 API에서 가져옵니다:
  `useQuery(orpc.<ns>.<proc>.queryOptions())`,
  `useMutation(orpc.<ns>.<proc>.mutationOptions(...))`. mutation 훅에서
  invalidate하지 마세요. `shared/api/query-client.ts`의 `MutationCache`가
  mutation이 끝날 때마다 활성 쿼리를 모두 다시 가져옵니다. 즉각적인 반응이
  필요하면 낙관적 업데이트를 쓰세요(`onMutate`에서 `queryClient.setQueryData(orpc.<ns>.list.queryKey(), …)`). 타입은 `@app/contract`에서 옵니다. API를 직접 `fetch`하지 마세요.
- **폼**은 손으로 복사한 zod 스키마가 아니라 계약의 스키마
  (예: `postSchema.pick(...)`)로 검증합니다. 그래야 폼과 API가 어긋나지 않습니다.
  사용자에게 보이는 메시지는 계약 스키마에 둡니다.
- **색상**은 테마 토큰(`text-muted-foreground`, `text-destructive`,
  `border-input`, `bg-primary`…)을 쓰고, `text-slate-400` 같은 원시 팔레트
  클래스는 쓰지 않습니다. 그래야 라이트/다크 테마가 유지됩니다.
- **UI** 프리미티브는 `src/shared/ui`(Base UI 기반 shadcn)에 있습니다. 이
  디렉터리에서 `bunx shadcn@latest add <component>`로 추가하세요.
  `components.json`이 이미 `shared/ui`와 `shared/lib`를 가리킵니다.
- `/api`는 `bun run dev` 중에는 API로 프록시되고, 프로덕션에서는 Vercel이 같은
  주소의 `/api/*`를 API 함수로 보내므로 API base URL을 설정할 필요가 없습니다.
