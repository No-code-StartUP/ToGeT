// Drizzle table definitions. Add tables here, then run `bun run db:generate`.
import type { PartyCategory, PostCategory } from "@app/contract";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const id = () =>
	text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
	text("created_at")
		.notNull()
		.$defaultFn(() => new Date().toISOString());

/** 공공시설. `rank`가 작을수록 내 장소에서 가깝습니다. */
export const facilities = sqliteTable("facilities", {
	id: id(),
	name: text("name").notNull(),
	category: text("category").$type<PartyCategory>().notNull(),
	area: text("area").notNull(),
	access: text("access").notNull(),
	feature: text("feature"),
	rank: integer("rank").notNull().default(0),
});

export const parties = sqliteTable("parties", {
	id: id(),
	title: text("title").notNull(),
	category: text("category").$type<PartyCategory>().notNull(),
	hostName: text("host_name").notNull(),
	facilityId: text("facility_id").references(() => facilities.id),
	place: text("place").notNull(),
	description: text("description").notNull().default(""),
	startsAt: text("starts_at").notNull(),
	endsAt: text("ends_at").notNull(),
	memberCount: integer("member_count").notNull().default(1),
	capacity: integer("capacity").notNull(),
	tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
	createdAt: createdAt(),
});

export const posts = sqliteTable("posts", {
	id: id(),
	category: text("category").$type<PostCategory>().notNull(),
	title: text("title").notNull(),
	body: text("body").notNull(),
	authorName: text("author_name").notNull(),
	likeCount: integer("like_count").notNull().default(0),
	commentCount: integer("comment_count").notNull().default(0),
	createdAt: createdAt(),
});

/** 내가 다녀온 시설. 로그인이 생기기 전까지는 한 사람(나)의 기록입니다. */
export const visits = sqliteTable("visits", {
	id: id(),
	facilityId: text("facility_id")
		.notNull()
		.references(() => facilities.id),
	visitedOn: text("visited_on").notNull(),
	note: text("note").notNull(),
	companionCount: integer("companion_count").notNull().default(0),
});

export const reviews = sqliteTable("reviews", {
	id: id(),
	facilityId: text("facility_id")
		.notNull()
		.references(() => facilities.id),
	body: text("body").notNull(),
	createdAt: createdAt(),
});

export const chatRooms = sqliteTable("chat_rooms", {
	id: id(),
	partyId: text("party_id")
		.notNull()
		.unique()
		.references(() => parties.id),
	partnerName: text("partner_name").notNull(),
	partnerIntro: text("partner_intro").notNull(),
	appointmentAt: text("appointment_at"),
	appointmentSpot: text("appointment_spot"),
});

export const chatMessages = sqliteTable("chat_messages", {
	id: id(),
	roomId: text("room_id")
		.notNull()
		.references(() => chatRooms.id),
	sender: text("sender").$type<"me" | "partner">().notNull(),
	body: text("body").notNull(),
	sentAt: text("sent_at")
		.notNull()
		.$defaultFn(() => new Date().toISOString()),
});
