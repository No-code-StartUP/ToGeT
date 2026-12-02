# shared

비즈니스와 무관한 구성 요소입니다. "Todo"나 "User"가 무엇인지 알아야 한다면
`entities`나 `features`에 속합니다. 슬라이스 없이 세그먼트만 있고, 세그먼트끼리는
서로 import할 수 있습니다.

## 세그먼트

- `ui/`: 도메인 지식이 없는 UI 프리미티브. Base UI 기반 shadcn 컴포넌트
  (`Dialog`, `DropdownMenu`, `Tooltip`…)와 직접 쓴 컴포넌트(shadcn 레지스트리에
  없는 프리미티브는 `ui/button.tsx` 패턴을 따름). Base UI는 Radix의 `asChild`가
  아니라 `render` prop으로 조합합니다:
  `<DialogTrigger render={<Button variant="ghost" />}>`.
  `Chip`(필터·목적·태그 칩), `SortMenu`(정렬 고르기 "최신순 ▼"), `Field`/`fieldInputClass`
  (폼 칸 묶음), `Button`의 `brand`·`secondary` 변형은 화면 여러 곳에서 쓰는 ToGeT
  공용 조각입니다(DESIGN.md 7장).
  Figma에서 내보낸 로고/아이콘 SVG는 `ui/icons/`에 두고 `ui/index.ts`에서 URL로
  export합니다(`<img src={togetLogo} width height alt>`). lucide에 같은 아이콘이
  있으면 lucide를 씁니다. 이 SVG들은 Biome 검사에서 제외됩니다.
- `api/`: 타입이 있는 oRPC `client`, 그 TanStack Query 헬퍼 `orpc`, 단일
  `queryClient`, 인증 전용 `supabase` 클라이언트. `client`는 요청마다 지금
  세션의 access token을 붙입니다.
- `config/`: `env.ts`가 `VITE_*` 환경 변수를 zod로 검증합니다. 환경 변수는 여기서만
  읽습니다.
- `lib/`: 작은 순수 헬퍼(`cn`, 설정된 `dayjs`). 추가하기 전에
  [`LIBRARIES.md`](../../LIBRARIES.md)를 확인하고, 새 헬퍼는 `lib/index.ts`에서
  export합니다.
- `hooks/`: 아직 없습니다. 필요할 때만 만드세요(shadcn이 컴포넌트에 필요한
  훅을 넣는 곳이기도 합니다).
