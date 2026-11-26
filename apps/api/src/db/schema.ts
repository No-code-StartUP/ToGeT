// Drizzle table definitions. Add tables here, then run `bun run db:generate`.
import type { PartyCategory } from "@app/contract";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const parties = sqliteTable("parties", {
	id: text("id")
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	title: text("title").notNull(),
	category: text("category").$type<PartyCategory>().notNull(),
	hostName: text("host_name").notNull(),
	place: text("place").notNull(),
	startsAt: text("starts_at").notNull(),
	endsAt: text("ends_at").notNull(),
	memberCount: integer("member_count").notNull().default(1),
	capacity: integer("capacity").notNull(),
	tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
	createdAt: text("created_at")
		.notNull()
		.$defaultFn(() => new Date().toISOString()),
});
