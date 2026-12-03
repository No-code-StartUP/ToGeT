# ToGeT 데이터 구조

어떤 데이터가 어디에 있고, 서로 어떻게 이어지며, 누가 무엇을 볼 수 있는지를 정리한
문서입니다. 칸 하나하나의 정확한 정의는 [`apps/api/src/db/schema.ts`](../apps/api/src/db/schema.ts)가
기준이고, 이 문서와 다르면 코드가 맞습니다.

## 한눈에 보기

데이터는 모두 **Supabase 프로젝트 하나**에 있습니다.

| 저장소 | 무엇을 | 누가 읽고 쓰나 |
|---|---|---|
| Postgres (표 13개) | 사람, 시설, 모임, 채팅, 글, 기록 | **API만**. 브라우저 키로는 표를 직접 못 읽음 |
| Auth | 이메일·비밀번호 계정 | 웹이 로그인, API는 토큰만 검증 |
| Storage `chat-images` | 채팅 사진 | API가 올리고, 하루짜리 서명 주소로만 보여줌 |
| Realtime | "새 채팅 메시지 있음" 신호 | 방에 속한 두 사람만 받음 |

```mermaid
erDiagram
    profiles ||--o{ parties : "연다(host)"
    facilities ||--o{ parties : "열리는 곳"
    parties ||--o{ party_members : "확정된 참여자"
    parties ||--o{ party_requests : "참여 신청"
    parties ||--o{ party_feedback : "끝난 뒤 평가"
    parties ||--o{ chat_rooms : "문의·신청 대화"
    chat_rooms ||--o{ chat_messages : ""
    profiles ||--o{ visits : "다녀온 기록"
    facilities ||--o{ visits : ""
    parties |o--o{ visits : "만든 모임"
    profiles ||--o{ reviews : ""
    facilities ||--o{ reviews : "별점·후기"
    profiles ||--o{ posts : "쓴다"
    posts ||--o{ post_comments : ""
    posts ||--o{ post_likes : ""
```

## 표

### 사람

**`profiles`**: 가입한 사람 한 명. id가 Supabase Auth 사용자 id와 같고, 가입하는 순간 DB
트리거가 닉네임과 함께 만듭니다.

| 칸 | 뜻 |
|---|---|
| `nickname` | 2~12자 |
| `place_name`, `place_lat`, `place_lng` | **내 장소**. 가까운 시설·모임을 고르는 기준점. 처음에는 고양시 덕양구 행신동. 지역을 고르면 그 지역 시설들의 평균 위치로 바뀜 |

이메일과 비밀번호는 여기 없고 Supabase Auth에만 있습니다.

### 공공시설

**`facilities`**: data.go.kr "전국공공시설개방정보표준데이터"(15013117)를 엑셀로 받아
`bun run db:import-facilities`로 넣습니다(약 7,157곳, 분기마다 갱신).

| 칸 | 뜻 |
|---|---|
| `name` / `venue` | 빌리는 공간(예: 동아리실) / 그 공간이 있는 건물(예: 행신도서관) |
| `type` | 원본 시설 유형. 여러 개면 "회의실+강의실" |
| `category` | 대표 모임 목적 7가지(운동, 스터디·회의, 소모임·행사, 공연·무대, 연습·합주, 취미·공방, 야외·캠핑). 주차장·매점처럼 모임 장소가 아니면 비어 있고, 추천에는 안 나오고 검색으로만 찾음 |
| `sport` | 운동 시설의 종목(배드민턴, 탁구 등). 운동이 아니면 비어 있음 |
| `sido`, `sigungu`, `dong`, `address`, `lat`, `lng` | 위치 |
| `weekday_hours`, `weekend_hours`, `closed_days` | 운영 시간, 쉬는 날 |
| `is_paid`, `fee`, `fee_unit_hours` | 요금. 화면에는 "2시간 10,000원"처럼 바꿔서 보여줌 |
| `capacity` | 최대 인원(모르면 비어 있음) |
| `amenities`, `apply_method`, `phone`, `homepage`, `manager` | 부대시설, 신청 방법, 전화, 예약·안내 페이지, 관리 기관 |

- 목적·종목은 공간 이름, 원본 유형, 건물 이름 순서로 낱말을 보고 정합니다(`apps/api/scripts/lib/facility-rows.ts`). 규칙을 바꾸면 다시 적재합니다.
- 원본에 **사진이 없어서** 시설 사진 칸도 없습니다. 화면의 회색 네모가 그 자리입니다.
- 다시 적재해도 원본에서 빠진 시설은 지우지 않습니다(그 시설에 열린 모임이 있을 수 있어서).

### 모임

**`parties`**: 공공시설에서 이웃을 모으는 모임 하나.

| 칸 | 뜻 |
|---|---|
| `host_id` | 모임장(`profiles`) |
| `facility_id`, `place` | 모임 장소(`facilities`)와 그 이름("행신도서관 동아리실") |
| `title`, `category`, `description`, `tags` | 제목, 목적, 소개(500자), 태그(최대 5개) |
| `starts_at`, `ends_at` | 일정. 이미 지난 시간으로는 만들 수 없음 |
| `capacity` | 정원(모임장 포함 2~20명) |
| `member_count` | 지금 인원(모임장 포함). 참여·취소·확정 때 함께 바뀜 |
| `join_mode` | `approval`(신청 → 모임장 확정, 기본값) 또는 `instant`(자리 있으면 바로 참여) |
| `meeting_point` | 시설 안 만날 곳(예: "정문 앞 벤치"). **모임장과 확정된 참여자에게만** API가 내려줌 |

**`party_members`**: 확정된 참여자(모임장은 여기 없고 `parties.host_id`). 모임 하나에
한 사람당 한 줄.

**`party_requests`**: 승인제 모임의 참여 신청. 신청은 정원을 차지하지 않습니다.
- `message`: 신청할 때 남긴 한마디(선택). 모임장과의 대화방 첫 메시지로도 들어감
- `status`: `pending`(기다리는 중) / `rejected`(거절됨, 다시 신청 못 함)
- 모임장이 확정하면 이 줄을 지우고 `party_members`로 옮깁니다.

**`party_feedback`**: 모임이 끝나고 7일 안에 함께한 사람끼리 남기는 평가. 보낸 사람 →
받은 사람마다 한 줄입니다.
- `praises`: 칭찬 도장(시간 약속, 친절해요, 초보 환영, 준비물 챙김, 분위기 메이커). 받은 사람의 기록에 횟수로 보이고, 누가 줬는지는 안 보임
- `concerns`: 아쉬운 점. **누구에게도 보여주지 않음**(운영 확인용)
- `no_show`: "안 왔어요". **모임장 1명 또는 참여자 2명**이 표시하면 결석으로 확정

### 채팅

**`chat_rooms`**: 모임 하나 × 참여하려는 사람(guest) 하나의 1:1 대화방. 상대는 언제나 그
모임의 모임장입니다. 문의하기나 참여 신청을 하면 생깁니다.

**`chat_messages`**: 방의 메시지. 글(`body`, 1000자) 또는 사진(`image_path`, Storage 경로)
중 하나. 이 표만 Realtime으로 "새 메시지" 신호를 보냅니다.

### 기록

**`visits`**: 내가 다녀온 시설 한 번. 직접 쓰는 게 아니라, **모임이 끝나면 모임장과 확정된
참여자에게 자동으로 생깁니다**(기록 탭을 열 때 만들어짐).
- 혼자 연 모임(인원 1명)과 노쇼가 확정된 사람은 생기지 않음
- `companion_count`: 함께한 사람 수 → "함께한 이웃" 숫자
- 시설별로 세면 기록 탭의 **도장판**이 됨

**`reviews`**: 다녀온 시설(`visits`에 있는 곳)에만 남기는 별점 1~5와 한 줄 후기. 시설 카드의
"★4.5 · 후기 2"가 여기서 나옵니다.

### 커뮤니티

**`posts`**: 동네 이야기 글. 분류는 잡담, 꿀팁, 질문, 후기. `like_count`, `comment_count`는
목록을 빨리 그리려고 저장해 둔 숫자이고, 공감·댓글이 생기거나 없어질 때 함께 바뀝니다.

**`post_comments`**: 댓글(500자). **`post_likes`**: 누가 어떤 글에 공감했는지(한 사람당 한 번).

## 저장하지 않고 계산하는 값

| 화면에 보이는 것 | 어디서 계산하나 |
|---|---|
| 출석 "23/24", "96%" | 끝났고 다른 사람이 확정됐던 모임 중 결석이 아닌 수 / 전체(`apps/api/src/attendance.ts`). 3번 이상이어야 %로 보여줌 |
| 받은 칭찬 | `party_feedback.praises`를 받은 사람별로 셈 |
| 시설 별점 | `reviews`의 평균(소수 한 자리)과 개수 |
| 거리 "도보 6분", "3.2km" | 내 장소와 시설 좌표의 직선거리(하버사인), DB에서 계산 |
| 홈 모임 목록 | 내 장소에서 20km 안 시설의 모임만 |

## 누가 무엇을 볼 수 있나

- **모든 표에 RLS(행 단위 권한)가 켜져 있고 정책이 없습니다.** 그래서 브라우저에 있는 Supabase 공개 키로는 어떤 표도 직접 못 읽고, 데이터는 늘 API를 거칩니다. API는 로그인 토큰으로 사용자를 확인한 뒤 권한을 따집니다.
- 예외는 `chat_messages` 하나입니다. 실시간 신호를 받으려고 "그 방의 두 사람만 읽기" 정책이 있습니다. 내용은 그래도 API로 다시 읽습니다.
- API가 지키는 규칙:
  - 대화방: 그 방의 모임장과 손님만(아니면 "없는 방"으로 답함)
  - 만날 곳: 모임장과 확정된 참여자만
  - 신청 확정·거절: 모임장만
  - 아쉬운 점(`concerns`): 아무에게도 안 내려줌
  - 신청자의 출석·칭찬: 신청을 보는 모임장에게만

## 바꿀 때

1. `apps/api/src/db/schema.ts`를 고칩니다. 화면·API가 쓰는 모양은 `packages/contract`도 같이 고칩니다.
2. `bun run db:generate`로 마이그레이션 SQL을 만들고 내용을 확인합니다.
3. `bun run db:migrate`로 적용합니다. **운영 DB에 바로 적용되니**, 배포 순서(머지 → 마이그레이션 → 배포)를 맞추고 팀에 알립니다. `bun run setup`에도 마이그레이션이 들어 있습니다.
4. 이 문서도 함께 고칩니다.
