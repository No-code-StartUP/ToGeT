// Drizzle table definitions (Supabase Postgres). Add tables here, then run `bun run db:generate`.
import type { PartyCategory, PostCategory } from "@app/contract";
import { sql } from "drizzle-orm";
import { customType, date, integer, jsonb, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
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
	createdAt: createdAt(),
}).enableRLS();

/** 공공시설. `rank`가 작을수록 내 장소에서 가깝습니다. */
export const facilities = pgTable("facilities", {
	id: id(),
	name: text("name").notNull(),
	category: text("category").$type<PartyCategory>().notNull(),
	area: text("area").notNull(),
	access: text("access").notNull(),
	feature: text("feature"),
	rank: integer("rank").notNull().default(0),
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

/** 내가 다녀온 시설. */
export const visits = pgTable("visits", {
	id: id(),
	userId: uuid("user_id")
		.notNull()
		.references(() => profiles.id, { onDelete: "cascade" }),
	facilityId: text("facility_id")
		.notNull()
		.references(() => facilities.id),
	visitedOn: date("visited_on", { mode: "string" }).notNull(),
	note: text("note").notNull(),
	companionCount: integer("companion_count").notNull().default(0),
}).enableRLS();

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
	body: text("body").notNull(),
	sentAt: timestamp("sent_at").notNull().default(sql`now()`),
}).enableRLS();
