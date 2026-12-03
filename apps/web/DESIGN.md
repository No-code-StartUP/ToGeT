# ToGeT 디자인 시스템

지금 코드에 있는 화면(홈, 커뮤니티, 기록, 모임 글 등록, 채팅)에서 뽑은
규칙입니다. 새 화면은 이 문서를 따르고, 규칙을 바꾸면 이 문서도 같은 커밋에서
고치세요. 값이 문서와 코드에서 다르면 **코드가 맞습니다**. 그때는 문서를
고치세요.

토큰은 [`src/app/styles/index.css`](src/app/styles/index.css), 공통 컴포넌트는
[`src/shared/ui`](src/shared/ui)에 있습니다.

## 1. 원칙

- **모바일 한 줄 화면.** 모든 화면은 폰 너비 한 칸입니다. 가로 그리드는 통계
  카드(3칸)처럼 짧은 값에만 씁니다.
- **회색 바탕 위 흰 카드.** 화면 배경은 `bg-background`(연회색)이고, 내용
  묶음은 `bg-card`(흰색) 카드입니다. **그림자는 쓰지 않습니다.** 칸은 배경색
  차이로만 나눕니다.
- **브랜드 색은 아껴 씁니다.** `brand`(#ff6160)는 화면의 주요 행동 버튼, 내
  말풍선, 고른 항목의 테두리, 로고에만 씁니다. 한 화면에 브랜드 색 버튼은
  하나입니다.
- **선택 상태는 검정입니다.** 필터 칩이 선택되면 `bg-primary`(거의 검정)로
  바뀝니다. 브랜드 색으로 선택 상태를 나타내지 않습니다(라디오 카드 테두리는
  예외).
- **라이트 모드만 디자인되어 있습니다.** `.dark` 토큰은 shadcn 기본값이 남아
  있을 뿐 확인된 디자인이 아닙니다.

## 2. 색

클래스는 항상 토큰 이름으로 씁니다(`bg-card`, `text-muted-foreground`).
`text-slate-400` 같은 원시 팔레트 클래스는 쓰지 않습니다.

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| `background` | `#f8f9fa` | 화면 배경, 채팅 입력칸 바탕 |
| `foreground` | `#17212b` | 기본 글자 |
| `card` | `#ffffff` | 카드, 입력칸, 하단 탭, 상단 헤더, 하단 버튼 영역 |
| `primary` | `#15181d` | 화면 제목, 선택된 칩 |
| `primary-foreground` | 거의 흰색 | 선택된 칩 글자 |
| `secondary` | `#f1f1f1` | 태그 칩, 태그 배지 |
| `muted-foreground` | `#64748b` | 보조 글자(시간, 장소, 힌트, 꺼진 탭) |
| `brand` | `#ff6160` | 주요 버튼, 내 말풍선, 고른 시설 테두리, 보내기 버튼 |
| `brand-foreground` | `#ffffff` | 브랜드 색 위 글자 |
| `border` | 연회색 | 입력칸 테두리, 채팅 입력창 윗줄 |
| `destructive` | 빨강 | 오류 문구, 잘못된 입력 테두리 |
| `ring` | 회색 | 포커스 링(`ring-ring/50`) |

투명도로 단계를 만듭니다. 예를 들어 `text-foreground/70`은 모임 카드의 모집
상태, `text-foreground/80`은 상대 이름, `text-brand/50`은 게시글 분류에 씁니다.

**아직 토큰이 아닌 색 (새로 쓰지 말 것):**

| 값 | 위치 | 고칠 방향 |
|---|---|---|
| `#dcdcdc` | 시설 사진 자리(`VisitRow`, 채팅 모임 카드) | 실제 사진이 들어오면 사라짐. 그전까지는 `bg-muted` |
| `#6c6c6c` | 꺼진 보내기 버튼 | `bg-muted-foreground` |
| `#b8bfcb` | 리뷰 입력 placeholder | `placeholder:text-muted-foreground` |
| `text-black` | 통계 숫자, 켜진 탭, 칩 일부 | `text-primary` |

## 3. 글자

글꼴은 **Pretendard Variable**입니다(`index.html`에서 CDN으로 불러옴). 크기와
줄 높이는 항상 짝으로 씁니다. 아래 표에 없는 크기는 새로 만들지 않습니다.

| 역할 | 크기 / 줄 높이 | 굵기 | 예 |
|---|---|---|---|
| 동네 이름(홈 머리) | 22 / 31 | bold | "고양시" |
| 화면 제목 | 20 / 29 | bold, `text-primary` | "기록" |
| 섹션 제목 | 18 / 25 (목록 머리는 26) | bold | "다녀온 시설", "이 모임에 맞는 공공시설" |
| 헤더 제목(스택 화면) | 18 / 25 | bold, `text-primary` | 채팅 상대 이름 |
| 모임 카드 제목 | 17 / 24 | bold | |
| 카드 제목, 주요 버튼 | 16 / 22 (버튼 23) | bold / medium | 게시글 제목, "글 등록하기" |
| 강조 본문 | 15 / 21 | medium | 채팅 모임 카드 장소 |
| 본문, 입력, 칸 이름 | 14 / 20 (말풍선 22) | regular / 칸 이름은 bold | |
| 보조 버튼, 보조 본문 | 13 / 18–19 | medium | "AI 추천", 약속 시간 |
| 메타, 칩, 힌트, 오류 | 12 / 17 | regular / medium | "오늘 13:00 · 장소" |
| 아주 작은 메타, 탭 이름 | 11 / 15 | medium / bold | "모집 중 · 2/4명", 말풍선 시각 |

`text-[13px] leading-[18px]`처럼 대괄호 값을 그대로 씁니다. 같은 조합이 세 번
넘게 반복되면 `@theme`에 텍스트 토큰을 만드세요.

## 4. 간격과 레이아웃

| 항목 | 값 |
|---|---|
| 화면 좌우 여백 | `px-5` (20px) |
| 탭 화면 위 여백 | `pt-[22px]`, 아래는 탭과 FAB를 피해 `pb-24` |
| 섹션 사이 | `gap-4`–`gap-5` (16–20px) |
| 목록 항목 사이 | 카드 `gap-3` (12px), 시설 라디오 `gap-[9px]` |
| 카드 안쪽 | 목록 카드 `p-3.5` (14px), 요약 카드 `p-4`, 줄 카드 `p-3` |
| 입력칸 안쪽 | `px-[13px] py-[13px]` |
| 카드 안 줄 간격 | `gap-[7px]` (모임, 게시글 카드) |

### 화면 뼈대

- **탭 화면**(홈, 커뮤니티, 채팅, 기록)은
  [`TabLayout`](src/widgets/tab-layout/ui/tab-layout.tsx)을 씁니다. 스크롤되는
  본문, 오른쪽 아래 떠 있는 + 버튼(`fab`, 57px), 높이 68px 하단 탭으로
  이루어집니다. 하단 탭은 `replace`로 애니메이션 없이 바뀝니다.
- **스택 화면**(채팅, 모임 글 등록처럼 `push`로 여는 화면)은 `AppScreen`
  안에 직접 그립니다.
  - 헤더: `h-20 bg-card px-4`. 왼쪽에 `ChevronLeft`(뒤로, `pop()`), 가운데에
    제목과 한 줄 설명, 오른쪽에 `Ellipsis`(더 보기)를 둡니다.
  - 하단 행동 영역: `shrink-0 bg-card p-5 pb-[max(20px,env(safe-area-inset-bottom))]`
    안에 주요 버튼 하나를 둡니다.
- 아래가 붙는 영역은 항상 `env(safe-area-inset-bottom)`을 더합니다.

## 5. 모서리

`--radius`는 10px이고 단계는 아래와 같습니다. Tailwind 기본값과 다르니
주의하세요.

| 클래스 | px | 쓰는 곳 |
|---|---|---|
| `rounded-lg` | 10 | 칩, 보조 버튼, 리뷰 버튼, 태그 입력 |
| `rounded-[10px]` | 10 | 입력칸, 일정 선택 칸, 보내기 버튼 |
| `rounded-xl` | 14 | 시설 라디오 카드, 줄 카드(`VisitRow`), 주요 버튼, 채팅 입력칸 |
| `rounded-[14px]` | 14 | 게시글 카드 (`rounded-xl`과 같은 값이니 새 코드는 `rounded-xl`) |
| `rounded-2xl` | 18 | 모임 카드, 요약 카드, 리뷰 카드, 말풍선, 약속 카드 |
| `rounded-full` | | FAB |

## 6. 아이콘

- 기본은 **lucide-react**입니다. 선 굵기는 `strokeWidth={1.5–1.8}`이고 크기는
  `size-6`(탭, 헤더), `size-5`/`size-[18px]`(목록 끝 화살표)입니다. 장식
  아이콘에는 `aria-hidden`을 붙입니다.
- 브랜드 아이콘(로고, 위치 별, FAB, 반짝이, 정렬 화살표)은 Figma에서 내보낸
  SVG이고 `src/shared/ui/icons`에 있습니다. `<img src width height alt="">`로
  씁니다.

## 7. 컴포넌트

### 공통 (`@/shared/ui`)

- **`Chip`**: 필터, 목적 선택, 태그에 쓰는 작은 버튼입니다.
  - `tone="choice"`(기본): 흰 바탕에 흐린 글자이고, `selected`이면 검정으로
    바뀝니다(`aria-pressed`). 필터와 목적 선택에 씁니다.
  - `tone="filled"`: 회색 바탕에 진한 글자. 고른 태그, "약속 보기"에 씁니다.
  - `tone="ghost"`: "+ 태그 추가" 같은 추가 동작에 씁니다.
  - `size`: `sm`(필터)과 `md`(태그)가 있습니다.
- **`SortMenu`**: 목록 제목 오른쪽의 "최신순 ▼"입니다. 누르면 그 목록의 정렬(이름은 각 entity의 `*SortLabels`)을 고르는 메뉴가 열립니다.
- **`Badge variant="secondary"`**: 모임 카드 태그입니다
  (`h-auto rounded-lg px-2.5 py-[5px] text-xs`).
- **`Skeleton`**: 로딩 자리입니다. 실제 카드와 같은 높이와 모서리에
  `bg-card`를 줍니다.
- **`Dialog`**: 값을 고르는 창(예: 일정 선택)입니다. 화면 이동 대신 씁니다.
- shadcn 원본(`Button`, `Input`, `Textarea`, `Select`, `Tabs`, `Card`,
  `Avatar`, `DropdownMenu`, `Tooltip`)은 다이얼로그 안처럼 디자인이 따로 없는
  곳에 씁니다. 화면 위 버튼은 아래 버튼 규칙을 따릅니다.

### 버튼

주요·보조 버튼은 `Button`의 `variant="brand" size="cta"` / `variant="secondary"
size="secondary"`를 씁니다. 아직 클래스를 직접 쓰는 곳(리뷰 버튼, 모임 등록의 보조
버튼)은 고칠 때 이 변형으로 옮기세요.

| 종류 | 클래스 | 예 |
|---|---|---|
| 주요(브랜드) | `<Button variant="brand" size="cta">` (51px, rounded-xl, 16 bold) | "글 등록하기", "로그인" |
| 카드 안 주요 | `h-12 rounded-lg bg-brand text-base font-medium text-brand-foreground` | "리뷰 남기기" |
| 보조 | `<Button variant="secondary" size="secondary">` (41px, rounded-lg, 13 medium) | "AI 추천", "직접 검색하기" |
| 글자 버튼 | `text-[13px] font-medium` (테두리, 바탕 없음) | "변경" |
| 아이콘 버튼 | lucide 아이콘 하나 + `aria-label` | 뒤로, 더 보기 |

누르는 동안에는 `disabled`로 막고 문구를 바꿉니다("글 등록하기" →
"올리는 중…").

### 입력

- 입력칸: `rounded-[10px] bg-card px-[13px] py-[13px] text-sm leading-5`. 줄을
  나란히 둘 때는 `h-12 border border-border`를 줍니다.
- 포커스는 `focus-visible:ring-2 focus-visible:ring-ring/50`, 잘못된 값은
  `aria-invalid:ring-2 aria-invalid:ring-destructive/40`(또는
  `aria-invalid:border-destructive`)입니다.
- **칸 묶음(`Field`, `@/shared/ui`)**: 칸 이름(14 bold) → 입력 → 오류(12,
  `text-destructive`) 또는 힌트(12, `text-muted-foreground`)를 `gap-2`로 쌓습니다.
  입력 요소에는 `fieldInputClass`를 붙입니다. 폼 전체 오류(서버 응답)는 제출 버튼
  바로 위에 `ErrorText`로 둡니다.
- 한글 입력 중 Enter는 무시합니다(`!e.nativeEvent.isComposing`).
- 폼 검증은 계약(`@app/contract`)의 zod 스키마로 합니다. 사용자에게 보이는
  메시지도 거기에 둡니다.

### 카드 (`entities/*/ui`)

| 컴포넌트 | 생김새 |
|---|---|
| `PartyCard` | 첫 줄 "모집 중 · n/m명"(11 bold)과 "작성자 · 상대시간", 제목(17 bold), 일정·장소(12 흐림), 태그 배지 |
| `PostCard` | 분류(11 bold `text-brand/50`), 제목(16 bold), 본문 한 줄 잘림, "작성자 · 시간"과 "공감 n · 댓글 n" |
| `FacilityOption` | 라디오 카드. 고르면 `border-brand`. 이름(14 bold) + "동네 · 가는 법 · 유형" + "최대 N명 · 요금 · 평일 시간"(12, `text-foreground/70`) |
| `FacilityInfo` | 시설 이용 정보 카드(`rounded-2xl bg-card p-4`). 이름 · 주소, 이름표(62px)+값 줄들, `bg-secondary` 보조 버튼 두 개(예약·안내 페이지 / 전화), 맨 아래 11px 안내문 |
| `VisitRow` | 52px 사진 자리 + 이름(14 medium) + "MM.DD · 메모" + 오른쪽 화살표 |
| `MessageBubble` | 내 메시지는 오른쪽 `bg-brand` 흰 글자, 상대는 왼쪽 `bg-card`. 최대 너비 290px, `rounded-2xl px-3.5 py-3`, 옆에 "오후 3:20" |
| 통계 카드 | `grid-cols-3 rounded-2xl bg-card p-4`, 값 18 bold 위 / 이름 11 아래 |

정보를 이어 붙일 때는 ` · `(가운데 점)을 씁니다.

### 고르기·검색 창 (Dialog)

지역 고르기, 시설 검색처럼 긴 목록에서 하나를 고를 때는 화면 이동 대신 `Dialog`를
씁니다. `max-h-[80dvh]`, 위에 제목(18 bold), 왼쪽 돋보기 아이콘이 있는 검색칸
(`fieldInputClass` + `border border-border pl-9`), 아래로 스크롤되는 목록입니다. 목록 한
줄은 `rounded-lg px-2 py-2.5`, 누르면 `bg-secondary`. 비어 있을 때와 못 불러왔을 때는
가운데 정렬 흐린 문구로 알려줍니다.

### 로그인 화면 (`pages/auth`)

Stackflow 밖의 단독 화면입니다. `max-w-md` 가운데 정렬, `px-5 pt-14`, 로고(73×24)와
화면 제목(20 bold, 두 줄까지) 아래에 로그인/회원가입 탭(41px, 선택 시 `bg-primary`)과
폼을 둡니다. 폼은 `Field`를 `gap-5`로 쌓고 맨 아래에 주요 버튼 하나를 둡니다.
메일을 보낸 뒤처럼 폼을 다 쓴 상태는 흰 카드(`rounded-xl bg-card p-4`) 안내문으로
바꿉니다.

## 8. 상태

| 상태 | 표현 |
|---|---|
| 로딩 | 실제 모양과 같은 `Skeleton` 몇 개 |
| 오류 | 가운데 정렬 `py-10 text-sm text-muted-foreground`. 예: "기록을 불러오지 못했어요." |
| 비어 있음 | `rounded-xl bg-card p-4 text-sm text-muted-foreground` 카드. 다음에 할 일을 알려줍니다. 예: "모임에 다녀오면 여기에 쌓여요." |
| 알림 | `sonner`의 `toast()` (위 가운데). 성공은 짧게, 실패는 이유와 함께 |
| 날짜 | `dayjs`. 목록은 `fromNow()`("3분 전"), 시각은 `"A h:mm"`("오후 3:20"), 날짜 구분선은 `"M월 D일 dddd"` |

## 9. 문구

- **해요체**로 짧게 씁니다. 예: "곧 쓸 수 있어요", "끝나는 시간이 시작 시간보다
  늦어야 해요".
- 부탁은 "~해주세요"로 씁니다. 예: "제목을 입력해주세요".
- 실패는 "~하지 못했어요"로 쓰고, 사용자 탓으로 쓰지 않습니다.
- placeholder는 실제 예시를 씁니다. 예: "같이 배드민턴 하실 고양시 분 모음~".

## 10. 접근성

- 아이콘만 있는 버튼에는 `aria-label`을 붙입니다.
- 칩 묶음은 `fieldset`에 `aria-label`을, 라디오 목록은 `sr-only` `legend`를
  둡니다.
- 섹션은 `aria-labelledby`로 제목과 잇습니다.
- 지금 탭은 `aria-current="page"`로 표시합니다.
- 장식 이미지는 `alt=""`로 둡니다.

## 11. 새 화면 체크리스트

1. 탭 화면이면 `TabLayout`, 스택 화면이면 `AppScreen`에 헤더(4장)와 하단 행동
   영역을 둡니다.
2. 색은 토큰으로, 글자 크기는 3장 표의 값으로만 씁니다.
3. 카드는 `bg-card`에 그림자 없이 둡니다. 모서리는 5장 표를 따릅니다.
4. 브랜드 색 버튼은 한 화면에 하나만 둡니다.
5. 로딩, 오류, 비어 있음을 모두 그립니다(8장).
6. 문구는 해요체로 씁니다.
