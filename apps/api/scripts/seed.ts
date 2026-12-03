// 데모 데이터를 Supabase에 (다시) 넣습니다: `bun run db:seed` (apps/api 또는 루트).
// 여러 번 돌려도 됩니다. 사용자는 이메일로 찾아서 없을 때만 만들고, 나머지 행은
// id 기준으로 덮어씁니다. 모임 일정과 대화 시각은 실행 시점(한국 시간) 기준으로 다시 잡힙니다.

import type { PartyCategory } from "@app/contract";
import { createClient } from "@supabase/supabase-js";
import { and, asc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import type { PgColumn, PgInsertValue, PgTable, PgUpdateSetSource } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { distanceMetersSql, facilityLabel } from "../src/geo";

const env = (name: string) => {
	const value = process.env[name];
	if (!value) throw new Error(`${name}이(가) .dev.vars에 없어요`);
	return value;
};

/**
 * 로그인해서 둘러볼 데모 계정. 이 계정으로 기록·대화가 채워져 있습니다.
 * 저장소가 공개라 비밀번호는 `.dev.vars`의 `DEMO_PASSWORD`로만 받고, 시드를 돌릴 때마다
 * 이미 있는 데모 계정의 비밀번호도 이 값으로 맞춥니다.
 */
const DEMO = { email: "demo@toget.dev", password: env("DEMO_PASSWORD"), nickname: "행신동새내기" };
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

/** 이메일로 사용자를 찾고 없으면 만듭니다. `resetPassword`면 있는 사용자의 비밀번호도 바꿉니다. */
async function ensureUser(
	email: string,
	password: string,
	nickname: string,
	resetPassword = false,
) {
	for (let page = 1; ; page++) {
		const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
		if (error) throw error;
		const found = data.users.find((u) => u.email === email);
		if (found) {
			if (resetPassword) {
				const { error } = await admin.auth.admin.updateUserById(found.id, { password });
				if (error) throw error;
			}
			return found.id;
		}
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

const meId = await ensureUser(DEMO.email, DEMO.password, DEMO.nickname, true);
const hostIds = new Map<string, string>();
for (const [i, nickname] of HOSTS.entries()) {
	hostIds.set(nickname, await ensureUser(`host${i + 1}@toget.dev`, crypto.randomUUID(), nickname));
}
const host = (nickname: string) => {
	const id = hostIds.get(nickname);
	if (!id) throw new Error(`시드 모임장 ${nickname}이(가) 없어요`);
	return id;
};

// 데모 모임은 데모 계정의 내 장소(기본값 고양시 덕양구 행신동)에서 가장 가까운 실제
// 공공시설에 엽니다. 시설은 `bun run db:import-facilities`로 먼저 적재돼 있어야 합니다.
const demoPlace = { lat: 37.6304, lng: 126.8378 };
const distance = distanceMetersSql(schema.facilities.lat, schema.facilities.lng, demoPlace);

/** 목적이 맞는 가장 가까운 시설. 이름·유형에 `hints` 중 하나가 들어간 곳을 먼저 찾습니다. */
async function nearest(category: PartyCategory, hints: string[] = []) {
	for (const hint of [...hints, null]) {
		const [found] = await db
			.select({
				id: schema.facilities.id,
				name: schema.facilities.name,
				venue: schema.facilities.venue,
			})
			.from(schema.facilities)
			.where(
				and(
					eq(schema.facilities.category, category),
					hint
						? or(
								ilike(schema.facilities.name, `%${hint}%`),
								ilike(schema.facilities.type, `%${hint}%`),
							)
						: undefined,
				),
			)
			.orderBy(asc(distance))
			.limit(1);
		if (found) return { facilityId: found.id, place: facilityLabel(found) };
	}
	throw new Error(`${category} 시설이 없어요. 먼저 bun run db:import-facilities를 실행하세요`);
}

const badminton = await nearest("sports", ["배드민턴"]);
const futsal = await nearest("sports", ["풋살", "축구"]);
const studyRoom = await nearest("study", ["도서관", "회의실"]);
const practice = await nearest("practice", ["합주", "연습", "음악"]);
const bookClub = await nearest("study", ["도서관", "동아리"]);
const tableTennis = await nearest("sports", ["탁구"]);

const partyRows: (typeof schema.parties.$inferInsert)[] = [
	{
		id: "seed-badminton",
		title: "같이 배드민턴 하실 고양시 분 모음~",
		category: "sports",
		hostId: host("주말랠리"),
		...badminton,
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
		...studyRoom,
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
		category: "practice",
		hostId: host("동네기타"),
		...practice,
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
		category: "study",
		hostId: host("책읽는밤"),
		...bookClub,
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
		...futsal,
		description: "경력 상관없이 즐겁게 뛰어요.",
		startsAt: kst(2, 19),
		endsAt: kst(2, 21),
		memberCount: 6,
		capacity: 10,
		tags: ["풋살", "경력 무관"],
		createdAt: minutesAgo(180),
	},
	{
		// 지난주(4일 전) 끝난 모임. 데모 계정이 출석했고, 아직 함께한 이웃 평가도 시설 후기도
		// 남기지 않았습니다(사용성 테스트 과제 7). 시드를 다시 돌리면 이 상태로 되돌아갑니다.
		id: "seed-past-badminton",
		title: "퇴근 후 배드민턴 한 게임",
		category: "sports",
		hostId: host("주말랠리"),
		...badminton,
		description: "가볍게 복식 두세 게임 했어요.",
		startsAt: kst(-4, 19),
		endsAt: kst(-4, 21),
		capacity: 4,
		tags: [],
	},
	{
		id: "seed-pingpong",
		title: "탁구칠 수 있는 분 모읍니다",
		category: "sports",
		hostId: meId,
		...tableTennis,
		description: "주말에 가볍게 랠리해요. 초보도 괜찮아요.",
		startsAt: kst(daysUntil(6), 14),
		endsAt: kst(daysUntil(6), 16),
		capacity: 4,
		tags: ["초보 환영"],
	},
];

/**
 * 참여 방식과 만날 곳. 데모 계정이 참여 중인 배드민턴과 데모 계정이 연 탁구는 승인제라
 * 만날 곳이 보이고, 토익은 승인제지만 데모 계정은 참여 전이라 잠겨 보입니다.
 */
const joinRules: Record<
	string,
	Pick<typeof schema.parties.$inferInsert, "joinMode" | "meetingPoint">
> = {
	"seed-badminton": { joinMode: "approval", meetingPoint: "체육관 입구" },
	"seed-toeic": { joinMode: "approval", meetingPoint: "2층 열람실 앞" },
	"seed-pingpong": { joinMode: "approval", meetingPoint: "정문 앞 벤치" },
};
const parties = partyRows.map((party) => ({
	joinMode: "instant" as const,
	meetingPoint: null,
	...party,
	...joinRules[party.id as string],
}));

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
		facilityId: badminton.facilityId,
		visitedOn: "2026-10-25",
		note: "셔틀러님과 단식",
		companionCount: 1,
	},
	{
		id: "seed-visit-2",
		userId: meId,
		facilityId: studyRoom.facilityId,
		visitedOn: "2026-11-02",
		note: "토익D-30님 외 1명",
		companionCount: 2,
	},
];
const reviews: (typeof schema.reviews.$inferInsert)[] = [
	{
		id: "seed-review-1",
		visitId: "seed-visit-2",
		userId: meId,
		facilityId: studyRoom.facilityId,
		rating: 5,
		body: "오전에는 자리가 넉넉해요. 콘센트는 창가 쪽에 있어요.",
		createdAt: "2026-11-02T09:00:00.000Z",
	},
];

// 배드민턴 모임장과 나눈 대화. 조금 전에 주고받은 것으로 넣어서 새 메시지가 그 아래에 붙습니다.
const room = { id: "seed-room-badminton", partyId: "seed-badminton", guestId: meId };
// 데모 계정이 연 탁구 모임에 들어온 참여 신청(모임장 화면에서 확정·거절해 볼 수 있음).
const applicant = host("동네산책");
const requestRoom = { id: "seed-room-pingpong", partyId: "seed-pingpong", guestId: applicant };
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
	{
		id: "seed-msg-request",
		roomId: requestRoom.id,
		senderId: applicant,
		body: "탁구 1년 정도 쳤어요. 토요일 오후 괜찮아요!",
		sentAt: minutesAgo(30),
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

await upsert(schema.parties, parties);

// 참여자. 모임의 memberCount(모임장 포함)와 맞도록 넣습니다. 데모 계정은 배드민턴 모임 참여 중.
const members: Record<string, string[]> = {
	"seed-badminton": [meId],
	"seed-past-badminton": [meId, host("동네산책")],
	"seed-toeic": [host("공부하는이웃")],
	"seed-book": [host("동네산책"), host("공부하는이웃")],
	"seed-futsal": ["주말랠리", "토익D-30", "동네기타", "책읽는밤", "동네산책"].map(host),
};
await db.delete(schema.partyMembers).where(
	inArray(
		schema.partyMembers.partyId,
		parties.map((p) => p.id as string),
	),
);
for (const [partyId, userIds] of Object.entries(members)) {
	await db.insert(schema.partyMembers).values(userIds.map((userId) => ({ partyId, userId })));
}
for (const party of parties) {
	await db
		.update(schema.parties)
		.set({ memberCount: 1 + (members[party.id as string]?.length ?? 0) })
		.where(eq(schema.parties.id, party.id as string));
}
await upsert(schema.posts, posts);
await upsert(schema.visits, visits);
await upsert(schema.reviews, reviews);
await upsert(schema.chatRooms, [room, requestRoom]);
// 지난 배드민턴: 테스트에서 남긴 평가와, 기록 탭을 열 때 생긴 방문 기록·후기를 지워서
// 다시 "평가하기"와 "한 줄 후기"가 뜨게 합니다(후기는 방문 기록을 지우면 함께 지워짐).
await db
	.delete(schema.partyFeedback)
	.where(eq(schema.partyFeedback.partyId, "seed-past-badminton"));
await db.delete(schema.visits).where(eq(schema.visits.partyId, "seed-past-badminton"));
// 지난 배드민턴에서 데모 계정이 받은 칭찬 도장.
await db.insert(schema.partyFeedback).values([
	{
		partyId: "seed-past-badminton",
		fromUserId: host("주말랠리"),
		toUserId: meId,
		praises: ["on_time", "kind"],
	},
	{
		partyId: "seed-past-badminton",
		fromUserId: host("동네산책"),
		toUserId: meId,
		praises: ["on_time", "beginner_friendly"],
	},
]);
await db.delete(schema.partyRequests).where(eq(schema.partyRequests.partyId, "seed-pingpong"));
await db.insert(schema.partyRequests).values({
	partyId: "seed-pingpong",
	userId: applicant,
	message: "탁구 1년 정도 쳤어요. 토요일 오후 괜찮아요!",
});
await upsert(schema.chatMessages, messages);
await client.end();

console.log(`시드 완료. 데모 계정: ${DEMO.email} (비밀번호는 .dev.vars의 DEMO_PASSWORD)`);
