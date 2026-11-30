// 데모 데이터를 Supabase에 (다시) 넣습니다: `bun run db:seed` (apps/api 또는 루트).
// 여러 번 돌려도 됩니다. 사용자는 이메일로 찾아서 없을 때만 만들고, 나머지 행은
// id 기준으로 덮어씁니다. 모임 일정과 대화 시각은 실행 시점(한국 시간) 기준으로 다시 잡힙니다.
import { createClient } from "@supabase/supabase-js";
import { sql } from "drizzle-orm";
import type { PgColumn, PgInsertValue, PgTable, PgUpdateSetSource } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

const env = (name: string) => {
	const value = process.env[name];
	if (!value) throw new Error(`${name}이(가) .dev.vars에 없어요`);
	return value;
};

/** 로그인해서 둘러볼 데모 계정. 이 계정으로 기록·대화가 채워져 있습니다. */
const DEMO = { email: "demo@toget.dev", password: "toget-demo-1234", nickname: "행신동새내기" };
const HOSTS = [
	"주말랠리",
	"토익D-30",
	"동네기타",
	"책읽는밤",
	"골때리는이웃",
	"동네산책",
	"공부하는이웃",
];

const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
	auth: { autoRefreshToken: false, persistSession: false },
});
const client = postgres(env("DIRECT_DATABASE_URL"), { max: 1 });
const db = drizzle(client, { schema });

async function ensureUser(email: string, password: string, nickname: string) {
	for (let page = 1; ; page++) {
		const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
		if (error) throw error;
		const found = data.users.find((u) => u.email === email);
		if (found) return found.id;
		if (data.users.length < 200) break;
	}
	const { data, error } = await admin.auth.admin.createUser({
		email,
		password,
		email_confirm: true,
		user_metadata: { nickname },
	});
	if (error) throw error;
	return data.user.id;
}

/** 오늘(한국 날짜)에서 `days`일 뒤 한국 시각 `hour`시를 UTC ISO로. */
function kst(days: number, hour: number) {
	const now = new Date(Date.now() + 9 * 3600_000);
	return new Date(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days, hour - 9),
	).toISOString();
}
/** 다음 `weekday`(0=일요일)까지 남은 날 수. 오늘이면 0. */
function daysUntil(weekday: number) {
	const today = new Date(Date.now() + 9 * 3600_000).getUTCDay();
	return (weekday - today + 7) % 7;
}
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const meId = await ensureUser(DEMO.email, DEMO.password, DEMO.nickname);
const hostIds = new Map<string, string>();
for (const [i, nickname] of HOSTS.entries()) {
	hostIds.set(nickname, await ensureUser(`host${i + 1}@toget.dev`, crypto.randomUUID(), nickname));
}
const host = (nickname: string) => {
	const id = hostIds.get(nickname);
	if (!id) throw new Error(`시드 모임장 ${nickname}이(가) 없어요`);
	return id;
};

// 내 장소(고양시 덕양구 행신동)에서 가까운 순서가 rank입니다.
const facilities: (typeof schema.facilities.$inferInsert)[] = [
	{
		id: "fac-badminton",
		name: "구민체육관 배드민턴장",
		category: "sports",
		area: "행신동",
		access: "도보 6분",
		feature: "배드민턴 코트",
		rank: 1,
	},
	{
		id: "fac-gym",
		name: "행신 공공체육관",
		category: "sports",
		area: "행신동",
		access: "도보 12분",
		feature: "실내 코트",
		rank: 2,
	},
	{
		id: "fac-sports-center",
		name: "덕양 국민체육센터",
		category: "sports",
		area: "행신동 주변",
		access: "대중교통 15분",
		feature: null,
		rank: 3,
	},
	{
		id: "fac-futsal",
		name: "체육공원 풋살장",
		category: "sports",
		area: "행신동 주변",
		access: "대중교통 20분",
		feature: "인조잔디 구장",
		rank: 4,
	},
	{
		id: "fac-seminar",
		name: "구립도서관 세미나실",
		category: "study",
		area: "행신동",
		access: "도보 8분",
		feature: "6인 세미나실",
		rank: 1,
	},
	{
		id: "fac-study-room",
		name: "행신동 행정복지센터 공유공간",
		category: "study",
		area: "행신동",
		access: "도보 10분",
		feature: "스터디룸",
		rank: 2,
	},
	{
		id: "fac-practice",
		name: "청소년수련관 연습실",
		category: "music",
		area: "행신동",
		access: "도보 9분",
		feature: "합주실",
		rank: 1,
	},
	{
		id: "fac-culture-hall",
		name: "덕양 문화의집 음악실",
		category: "music",
		area: "행신동 주변",
		access: "대중교통 14분",
		feature: "피아노 구비",
		rank: 2,
	},
	{
		id: "fac-book-cafe",
		name: "시립도서관 북카페",
		category: "culture",
		area: "행신동",
		access: "도보 11분",
		feature: "모임 테이블",
		rank: 1,
	},
	{
		id: "fac-art-room",
		name: "주민자치센터 공예실",
		category: "culture",
		area: "행신동 주변",
		access: "대중교통 12분",
		feature: "작업 테이블",
		rank: 2,
	},
];

const parties: (typeof schema.parties.$inferInsert)[] = [
	{
		id: "seed-badminton",
		title: "같이 배드민턴 하실 고양시 분 모음~",
		category: "sports",
		hostId: host("주말랠리"),
		facilityId: "fac-badminton",
		place: "구민체육관 배드민턴장",
		description:
			"처음이신 분도 환영해요! 가볍게 랠리하고 시간 맞는 분들과 함께 즐겨요. 라켓은 챙겨주세요.",
		startsAt: kst(0, 13),
		endsAt: kst(0, 18),
		memberCount: 2,
		capacity: 4,
		tags: ["배드민턴", "초보 환영"],
		createdAt: minutesAgo(5),
	},
	{
		id: "seed-toeic",
		title: "도서관에서 같이 토익 공부해요",
		category: "study",
		hostId: host("토익D-30"),
		facilityId: "fac-seminar",
		place: "구립도서관 세미나실",
		description: "한 달 동안 같은 시간에 모여서 공부해요.",
		startsAt: kst(1, 14),
		endsAt: kst(1, 17),
		memberCount: 2,
		capacity: 3,
		tags: ["토익", "꾸준히 함께"],
		createdAt: minutesAgo(18),
	},
	{
		id: "seed-jam",
		title: "주말에 가볍게 합주하실 분!",
		category: "music",
		hostId: host("동네기타"),
		facilityId: "fac-practice",
		place: "청소년수련관 연습실",
		description: "아는 곡 몇 개 맞춰보고 가볍게 즐겨요.",
		startsAt: kst(daysUntil(6), 13),
		endsAt: kst(daysUntil(6), 15),
		memberCount: 1,
		capacity: 4,
		tags: ["합주", "취미 모임"],
		createdAt: minutesAgo(32),
	},
	{
		id: "seed-book",
		title: "한 달에 한 권, 동네 독서 모임",
		category: "culture",
		hostId: host("책읽는밤"),
		facilityId: "fac-book-cafe",
		place: "시립도서관 북카페",
		description: "이번 달 책을 읽고 이야기 나눠요.",
		startsAt: kst(daysUntil(0), 19),
		endsAt: kst(daysUntil(0), 21),
		memberCount: 3,
		capacity: 6,
		tags: ["독서", "대화 위주"],
		createdAt: minutesAgo(60),
	},
	{
		id: "seed-futsal",
		title: "평일 저녁 풋살 한 판 하실 분",
		category: "sports",
		hostId: host("골때리는이웃"),
		facilityId: "fac-futsal",
		place: "체육공원 풋살장",
		description: "경력 상관없이 즐겁게 뛰어요.",
		startsAt: kst(2, 19),
		endsAt: kst(2, 21),
		memberCount: 6,
		capacity: 10,
		tags: ["풋살", "경력 무관"],
		createdAt: minutesAgo(180),
	},
];

const posts: (typeof schema.posts.$inferInsert)[] = [
	{
		id: "seed-post-tip",
		category: "tip",
		title: "배드민턴장 처음 갈 때 챙기면 좋은 것",
		body: "라켓이랑 실내 운동화, 셔틀콕까지 챙겨가요.",
		authorId: host("주말랠리"),
		likeCount: 24,
		commentCount: 8,
		createdAt: minutesAgo(10),
	},
	{
		id: "seed-post-chat",
		category: "chat",
		title: "운동 끝나고 나면 왜 이렇게 배고플까요",
		body: "체육관만 다녀오면 밥을 두 공기 먹게 돼요 ㅋㅋ",
		authorId: host("동네산책"),
		likeCount: 18,
		commentCount: 12,
		createdAt: minutesAgo(25),
	},
	{
		id: "seed-post-question",
		category: "question",
		title: "도서관 세미나실, 혼자 예약해도 되나요?",
		body: "다음 주 스터디 장소를 알아보고 있어요.",
		authorId: host("공부하는이웃"),
		likeCount: 5,
		commentCount: 6,
		createdAt: minutesAgo(42),
	},
	{
		id: "seed-post-review",
		category: "review",
		title: "청소년수련관 연습실 다녀왔어요",
		body: "앰프 상태가 좋고 방음도 잘 돼요. 주말 오전이 한산해요.",
		authorId: host("동네기타"),
		likeCount: 11,
		commentCount: 3,
		createdAt: minutesAgo(120),
	},
];

const visits: (typeof schema.visits.$inferInsert)[] = [
	{
		id: "seed-visit-1",
		userId: meId,
		facilityId: "fac-badminton",
		visitedOn: "2026-10-25",
		note: "셔틀러님과 단식",
		companionCount: 1,
	},
	{
		id: "seed-visit-2",
		userId: meId,
		facilityId: "fac-seminar",
		visitedOn: "2026-11-02",
		note: "토익D-30님 외 1명",
		companionCount: 2,
	},
];
const reviews: (typeof schema.reviews.$inferInsert)[] = [
	{
		id: "seed-review-1",
		userId: meId,
		facilityId: "fac-seminar",
		body: "오전에는 자리가 넉넉해요. 콘센트는 창가 쪽에 있어요.",
		createdAt: "2026-11-02T09:00:00.000Z",
	},
];

// 배드민턴 모임장과 나눈 대화. 조금 전에 주고받은 것으로 넣어서 새 메시지가 그 아래에 붙습니다.
const room = {
	id: "seed-room-badminton",
	partyId: "seed-badminton",
	guestId: meId,
	appointmentAt: kst(0, 19),
	appointmentSpot: "체육관 입구",
};
const rally = host("주말랠리");
const messages: (typeof schema.chatMessages.$inferInsert)[] = [
	{
		id: "seed-msg-1",
		roomId: room.id,
		senderId: rally,
		body: "안녕하세요! 오늘 저녁에 같이 배드민턴 치기로 한 주말랠리예요.",
		sentAt: minutesAgo(4),
	},
	{
		id: "seed-msg-2",
		roomId: room.id,
		senderId: meId,
		body: "안녕하세요! 반가워요. 7시에 체육관 입구에서 뵐까요?",
		sentAt: minutesAgo(3),
	},
	{
		id: "seed-msg-3",
		roomId: room.id,
		senderId: rally,
		body: "좋아요! 라켓은 제가 하나 더 가져갈게요. 편한 운동화만 신고 오세요.",
		sentAt: minutesAgo(2),
	},
	{
		id: "seed-msg-4",
		roomId: room.id,
		senderId: meId,
		body: "감사해요! 이따 뵐게요.",
		sentAt: minutesAgo(1.5),
	},
];

/** id가 같으면 나머지 칸(camelCase 키 → snake_case 칸)을 새 값으로 덮어씁니다. */
function overwrite(keys: string[]) {
	const column = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
	return Object.fromEntries(keys.map((k) => [k, sql.raw(`excluded."${column(k)}"`)]));
}

/** 시드 테이블은 모두 문자열 `id`를 기본 키로 가집니다. */
type SeedTable = PgTable & { id: PgColumn };

async function upsert<T extends SeedTable>(table: T, rows: PgInsertValue<T>[]) {
	const [first] = rows;
	if (!first) return;
	const keys = Object.keys(first).filter((k) => k !== "id");
	await db
		.insert(table)
		.values(rows)
		.onConflictDoUpdate({ target: table.id, set: overwrite(keys) as PgUpdateSetSource<T> });
}

await upsert(schema.facilities, facilities);
await upsert(schema.parties, parties);
await upsert(schema.posts, posts);
await upsert(schema.visits, visits);
await upsert(schema.reviews, reviews);
await upsert(schema.chatRooms, [room]);
await upsert(schema.chatMessages, messages);
await client.end();

console.log(`시드 완료. 데모 계정: ${DEMO.email} / ${DEMO.password}`);
