// Drizzle table definitions (Supabase Postgres). Add tables here, then run `bun run db:generate`.
import {
	type Concern,
	type JoinMode,
	joinModeSchema,
	type PartyCategory,
	type PostCategory,
	type Praise,
	partyCategorySchema,
	postCategorySchema,
	type Sport,
	sportSchema,
} from "@app/contract";
import { type SQL, sql } from "drizzle-orm";
import {
	type AnyPgColumn,
	boolean,
	check,
	customType,
	date,
	doublePrecision,
	foreignKey,
	index,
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
 * 계약의 enum 값만 받는 CHECK. 계약에 값을 더하거나 빼면 `db:generate`가 이 검사를
 * 바꾸는 마이그레이션을 만듭니다(적용 전에 그 값을 쓰는 행이 없는지 확인하세요).
 */
const oneOf = (column: AnyPgColumn, values: readonly string[]): SQL =>
	sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(", "))})`;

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
export const facilities = pgTable(
	"facilities",
	{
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
		/**
		 * 가장 최근 적재한 원본에 있으면 true. 원본에서 빠진 시설은 지우지 않고(그곳에 열린
		 * 모임·기록이 있을 수 있어서) false로 두며, 추천·검색·지역 고르기에서 뺍니다.
		 */
		active: boolean("active").notNull().default(true),
		/** 데모용 건물 사진(검색 썸네일 주소)과 원본 사진 주소. `db:fetch-photos`가 채움. */
		photoUrl: text("photo_url"),
		photoSource: text("photo_source"),
	},
	(t) => [
		// 목적·종목으로 거른 뒤 거리순(추천, 목록), 지역 고르기(시·도 → 시·군·구 → 동).
		index("facilities_category_sport_idx").on(t.category, t.sport),
		index("facilities_region_idx").on(t.sido, t.sigungu, t.dong),
		check("facilities_category_check", oneOf(t.category, partyCategorySchema.options)),
		check("facilities_sport_check", oneOf(t.sport, sportSchema.options)),
	],
).enableRLS();

export const parties = pgTable(
	"parties",
	{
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
		/** instant: 자리가 있으면 바로 참여, approval: 신청 → 모임장이 확정. */
		joinMode: text("join_mode").$type<JoinMode>().notNull().default("approval"),
		/** 시설 안에서 만날 곳(예: "정문 앞 벤치"). 모임장과 확정된 참여자에게만 보입니다. */
		meetingPoint: text("meeting_point"),
		createdAt: createdAt(),
	},
	(t) => [
		index("parties_created_at_idx").on(t.createdAt),
		index("parties_host_id_idx").on(t.hostId),
		index("parties_facility_id_idx").on(t.facilityId),
		check("parties_category_check", oneOf(t.category, partyCategorySchema.options)),
		check("parties_join_mode_check", oneOf(t.joinMode, joinModeSchema.options)),
		check("parties_time_check", sql`${t.endsAt} > ${t.startsAt}`),
		// 계약과 같은 범위(나를 포함해 2~20명). 인원은 모임장 1명부터 정원까지.
		check("parties_capacity_check", sql`${t.capacity} between 2 and 20`),
		check("parties_member_count_check", sql`${t.memberCount} between 1 and ${t.capacity}`),
	],
).enableRLS();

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
	// 기본 키(party_id, user_id)가 모임별 조회를, 이 인덱스가 "내가 참여한 모임"을 맡습니다.
	(t) => [
		primaryKey({ columns: [t.partyId, t.userId] }),
		index("party_members_user_id_idx").on(t.userId),
	],
).enableRLS();

/**
 * 승인제 모임의 참여 신청. 확정되면 행을 지우고 party_members로 옮기고, 거절되면
 * rejected로 남아 다시 신청할 수 없습니다. 신청 중에는 정원을 차지하지 않습니다.
 */
export const partyRequests = pgTable(
	"party_requests",
	{
		partyId: text("party_id")
			.notNull()
			.references(() => parties.id, { onDelete: "cascade" }),
		userId: uuid("user_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		/** 신청할 때 남긴 한마디. 없으면 빈 문자열. */
		message: text("message").notNull().default(""),
		status: text("status").$type<"pending" | "rejected">().notNull().default("pending"),
		createdAt: createdAt(),
	},
	// 기본 키(party_id, user_id)가 모임별 조회를, 이 인덱스가 "내가 신청한 모임"을 맡습니다.
	(t) => [
		primaryKey({ columns: [t.partyId, t.userId] }),
		index("party_requests_user_id_idx").on(t.userId),
		check("party_requests_status_check", sql`${t.status} in ('pending', 'rejected')`),
	],
).enableRLS();

/**
 * 끝난 모임에서 함께한 사람에게 남긴 평가(보낸 사람 → 받은 사람, 모임마다 한 번).
 * 칭찬은 받은 사람의 기록에 보이고, 아쉬운 점(concerns)은 누구에게도 보여주지 않습니다.
 * 노쇼는 모임장 1명 또는 참여자 2명이 표시하면 결석으로 확정됩니다(`src/attendance.ts`).
 */
export const partyFeedback = pgTable(
	"party_feedback",
	{
		partyId: text("party_id")
			.notNull()
			.references(() => parties.id, { onDelete: "cascade" }),
		fromUserId: uuid("from_user_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		toUserId: uuid("to_user_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		noShow: boolean("no_show").notNull().default(false),
		praises: jsonb("praises").$type<Praise[]>().notNull().default(sql`'[]'::jsonb`),
		concerns: jsonb("concerns").$type<Concern[]>().notNull().default(sql`'[]'::jsonb`),
		createdAt: createdAt(),
	},
	// 기본 키가 "이 모임에 내가 보낸 평가"를, 인덱스가 "내가 받은 평가"를 맡습니다.
	(t) => [
		primaryKey({ columns: [t.partyId, t.fromUserId, t.toUserId] }),
		index("party_feedback_to_user_id_idx").on(t.toUserId),
		check("party_feedback_not_self_check", sql`${t.fromUserId} <> ${t.toUserId}`),
	],
).enableRLS();

export const posts = pgTable(
	"posts",
	{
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
	},
	(t) => [
		index("posts_created_at_idx").on(t.createdAt),
		check("posts_category_check", oneOf(t.category, postCategorySchema.options)),
		check("posts_counts_check", sql`${t.likeCount} >= 0 and ${t.commentCount} >= 0`),
	],
).enableRLS();

export const postComments = pgTable(
	"post_comments",
	{
		id: id(),
		postId: text("post_id")
			.notNull()
			.references(() => posts.id, { onDelete: "cascade" }),
		authorId: uuid("author_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		body: text("body").notNull(),
		createdAt: createdAt(),
	},
	(t) => [index("post_comments_post_id_idx").on(t.postId, t.createdAt)],
).enableRLS();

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
	// 유일 키(user_id, party_id)가 "내 방문 기록" 조회도 맡습니다.
	(t) => [
		unique().on(t.userId, t.partyId),
		// 후기가 (방문, 사람, 시설)을 한꺼번에 가리킬 수 있게 하는 키(reviews의 외래키 대상).
		unique("visits_id_user_facility_unique").on(t.id, t.userId, t.facilityId),
		check("visits_companion_count_check", sql`${t.companionCount} >= 0`),
	],
).enableRLS();

/**
 * 다녀온 시설에 남기는 별점과 한 줄 후기. 방문 한 번에 후기 하나이고, 외래키가
 * (방문, 사람, 시설)을 함께 가리켜서 "내가 다녀온 그 시설"에만 남길 수 있게 DB가 막습니다.
 * 방문 기록이 지워지면(노쇼 확정) 후기도 함께 지워집니다.
 */
export const reviews = pgTable(
	"reviews",
	{
		id: id(),
		visitId: text("visit_id").notNull().unique(),
		userId: uuid("user_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		facilityId: text("facility_id")
			.notNull()
			.references(() => facilities.id),
		/** 1~5 */
		rating: integer("rating").notNull(),
		body: text("body").notNull(),
		createdAt: createdAt(),
	},
	(t) => [
		index("reviews_user_id_idx").on(t.userId, t.facilityId),
		index("reviews_facility_id_idx").on(t.facilityId),
		check("reviews_rating_check", sql`${t.rating} between 1 and 5`),
		foreignKey({
			name: "reviews_visit_fk",
			columns: [t.visitId, t.userId, t.facilityId],
			foreignColumns: [visits.id, visits.userId, visits.facilityId],
		}).onDelete("cascade"),
	],
).enableRLS();

/**
 * 모임 인증샷. 모임이 시작한 뒤 모임장과 확정된 참여자가 올리고, 모임 상세(그리고 같은
 * 모임장의 다음 모임의 "지난 모임")에서 누구나 봅니다. 파일은 chat-images 버킷의
 * `parties/<모임 id>/…`에 있습니다.
 */
export const partyPhotos = pgTable(
	"party_photos",
	{
		id: id(),
		partyId: text("party_id")
			.notNull()
			.references(() => parties.id, { onDelete: "cascade" }),
		uploaderId: uuid("uploader_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		path: text("path").notNull(),
		createdAt: createdAt(),
	},
	(t) => [index("party_photos_party_id_idx").on(t.partyId, t.createdAt)],
).enableRLS();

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
		createdAt: createdAt(),
	},
	// 유일 키(party_id, guest_id)가 모임별 조회를, 이 인덱스가 "내가 손님인 방"을 맡습니다.
	(t) => [unique().on(t.partyId, t.guestId), index("chat_rooms_guest_id_idx").on(t.guestId)],
).enableRLS();

export const chatMessages = pgTable(
	"chat_messages",
	{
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
	},
	// 방의 메시지를 보낸 순서로. 실시간 RLS 정책(is_chat_participant)도 방 id로 찾습니다.
	(t) => [index("chat_messages_room_id_idx").on(t.roomId, t.sentAt)],
).enableRLS();

/**
 * 모임 단체방의 메시지. 방은 모임마다 하나라 따로 표를 두지 않고 모임 id로 묶습니다.
 * 모임장과 확정된 참여자만 읽고 쓸 수 있습니다(API의 `chat.group`, 실시간은 migrations 0020의 RLS 정책).
 */
export const partyMessages = pgTable(
	"party_messages",
	{
		id: id(),
		partyId: text("party_id")
			.notNull()
			.references(() => parties.id, { onDelete: "cascade" }),
		senderId: uuid("sender_id")
			.notNull()
			.references(() => profiles.id, { onDelete: "cascade" }),
		body: text("body").notNull(),
		sentAt: timestamp("sent_at").notNull().default(sql`now()`),
	},
	(t) => [index("party_messages_party_id_idx").on(t.partyId, t.sentAt)],
).enableRLS();
