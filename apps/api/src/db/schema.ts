// Drizzle table definitions (Supabase Postgres). Add tables here, then run `bun run db:generate`.
import type { PartyCategory, PostCategory, Sport } from "@app/contract";
import { sql } from "drizzle-orm";
import {
	boolean,
	customType,
	date,
	doublePrecision,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
	unique,
	uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

/** 시각은 timestamptz로 저장하고, 계약대로 ISO 문자열로 꺼냅니다. */
const timestamp = customType<{ data: string; driverData: string | Date }>({
	dataType: () => "timestamp with time zone",
	fromDriver: (value) => new Date(value).toISOString(),
	toDriver: (value) => value,
});

const id = () =>
	text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp("created_at").notNull().default(sql`now()`);

/**
 * 가입한 사람. Supabase Auth 사용자(auth.users)와 id가 같고, 가입할 때
 * 트리거(migrations의 handle_new_user)가 닉네임과 함께 만듭니다.
 */
export const profiles = pgTable("profiles", {
	id: uuid("id")
		.primaryKey()
		.references(() => authUsers.id, { onDelete: "cascade" }),
	nickname: text("nickname").notNull(),
	/** 내 장소. 가까운 시설을 고르는 기준입니다. 처음에는 고양시 덕양구 행신동입니다. */
	placeName: text("place_name").notNull().default("고양시 덕양구 행신동"),
	placeLat: doublePrecision("place_lat").notNull().default(37.6304),
	placeLng: doublePrecision("place_lng").notNull().default(126.8378),
	createdAt: createdAt(),
}).enableRLS();

/**
 * 공공시설. 전국공공시설개방정보표준데이터(data.go.kr 15013117)를
 * `bun run db:import-facilities`로 적재합니다. `name`은 빌리는 공간(예: 동아리실),
 * `venue`는 그 공간이 있는 건물입니다.
 */
export const facilities = pgTable("facilities", {
	id: id(),
	name: text("name").notNull(),
	venue: text("venue").notNull(),
	/** 원본 유형(오타만 고침). 여러 개면 "회의실+강의실". */
	type: text("type").notNull(),
	/** 대표 모임 목적. null이면(주차장 등) 추천에는 안 나오고 검색으로만 찾습니다. */
	category: text("category").$type<PartyCategory>(),
	/** 운동 시설의 종목. 운동이 아니면 null. */
	sport: text("sport").$type<Sport>(),
	sido: text("sido").notNull(),
	sigungu: text("sigungu").notNull(),
	dong: text("dong"),
	address: text("address").notNull(),
	lat: doublePrecision("lat").notNull(),
	lng: doublePrecision("lng").notNull(),
	closedDays: text("closed_days"),
	weekdayHours: text("weekday_hours"),
	weekendHours: text("weekend_hours"),
	isPaid: boolean("is_paid").notNull(),
	fee: text("fee"),
	/** 요금의 기준 시간(시간). 예: 2 → "2시간 10,000원" */
	feeUnitHours: integer("fee_unit_hours"),
	capacity: integer("capacity"),
	amenities: text("amenities"),
	applyMethod: text("apply_method"),
	phone: text("phone"),
	homepage: text("homepage"),
	manager: text("manager"),
	dataDate: date("data_date", { mode: "string" }),
}).enableRLS();

export const parties = pgTable("parties", {
	id: id(),
	title: text("title").notNull(),
	category: text("category").$type<PartyCategory>().notNull(),
	hostId: uuid("host_id")
		.notNull()
		.references(() => profiles.id, { onDelete: "cascade" }),
	facilityId: text("facility_id").references(() => facilities.id),
	place: text("place").notNull(),
	description: text("description").notNull().default(""),
	startsAt: timestamp("starts_at").notNull(),
	endsAt: timestamp("ends_at").notNull(),
	memberCount: integer("member_count").notNull().default(1),
	capacity: integer("capacity").notNull(),
	tags: jsonb("tags").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
	createdAt: createdAt(),
}).enableRLS();

/** 모임 참여자(모임장 제외). 모임의 member_count는 모임장 1 + 이 행 수입니다. */
export const partyMembers = pgTable(
	"party_members",
	{
		partyId: text("party_id")
			.notNull()
			.references(() => parties.id, { onDelete: "cascade" }),
		userId: uuid("user_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		joinedAt: timestamp("joined_at").notNull().default(sql`now()`),
	},
	(t) => [primaryKey({ columns: [t.partyId, t.userId] })],
).enableRLS();

export const posts = pgTable("posts", {
	id: id(),
	category: text("category").$type<PostCategory>().notNull(),
	title: text("title").notNull(),
	body: text("body").notNull(),
	authorId: uuid("author_id")
		.notNull()
		.references(() => profiles.id, { onDelete: "cascade" }),
	likeCount: integer("like_count").notNull().default(0),
	commentCount: integer("comment_count").notNull().default(0),
	createdAt: createdAt(),
}).enableRLS();

export const postComments = pgTable("post_comments", {
	id: id(),
	postId: text("post_id")
		.notNull()
		.references(() => posts.id, { onDelete: "cascade" }),
	authorId: uuid("author_id")
		.notNull()
		.references(() => profiles.id, { onDelete: "cascade" }),
	body: text("body").notNull(),
	createdAt: createdAt(),
}).enableRLS();

/** 누가 어떤 글에 공감했는지. 글의 like_count는 이 행을 더하고 뺄 때 함께 바뀝니다. */
export const postLikes = pgTable(
	"post_likes",
	{
		postId: text("post_id")
			.notNull()
			.references(() => posts.id, { onDelete: "cascade" }),
		userId: uuid("user_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		createdAt: createdAt(),
	},
	(t) => [primaryKey({ columns: [t.postId, t.userId] })],
).enableRLS();

/** 내가 다녀온 시설. 모임이 끝나면 모임장과 참여자에게 자동으로 생깁니다(`party_id`). */
export const visits = pgTable(
	"visits",
	{
		id: id(),
		userId: uuid("user_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		/** 이 기록을 만든 모임. 모임이 지워져도 기록은 남습니다. */
		partyId: text("party_id").references(() => parties.id, { onDelete: "set null" }),
		facilityId: text("facility_id")
			.notNull()
			.references(() => facilities.id),
		visitedOn: date("visited_on", { mode: "string" }).notNull(),
		note: text("note").notNull(),
		companionCount: integer("companion_count").notNull().default(0),
	},
	(t) => [unique().on(t.userId, t.partyId)],
).enableRLS();

export const reviews = pgTable("reviews", {
	id: id(),
	userId: uuid("user_id")
		.notNull()
		.references(() => profiles.id, { onDelete: "cascade" }),
	facilityId: text("facility_id")
		.notNull()
		.references(() => facilities.id),
	body: text("body").notNull(),
	createdAt: createdAt(),
}).enableRLS();

/** 모임 하나를 두고 참여하려는 사람(guest)과 모임장이 나누는 1:1 대화방. */
export const chatRooms = pgTable(
	"chat_rooms",
	{
		id: id(),
		partyId: text("party_id")
			.notNull()
			.references(() => parties.id, { onDelete: "cascade" }),
		guestId: uuid("guest_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		appointmentAt: timestamp("appointment_at"),
		appointmentSpot: text("appointment_spot"),
		createdAt: createdAt(),
	},
	(t) => [unique().on(t.partyId, t.guestId)],
).enableRLS();

export const chatMessages = pgTable("chat_messages", {
	id: id(),
	roomId: text("room_id")
		.notNull()
		.references(() => chatRooms.id, { onDelete: "cascade" }),
	senderId: uuid("sender_id")
		.notNull()
		.references(() => profiles.id, { onDelete: "cascade" }),
	/** 사진만 보낸 메시지는 빈 문자열. */
	body: text("body").notNull().default(""),
	/** 채팅 사진의 Storage 경로(chat-images 버킷). 사진이 없으면 null. */
	imagePath: text("image_path"),
	sentAt: timestamp("sent_at").notNull().default(sql`now()`),
}).enableRLS();
