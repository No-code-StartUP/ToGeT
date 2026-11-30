import { and, desc, eq, getTableColumns, ilike, or } from "drizzle-orm";
import { schema } from "../db";
import { authed } from "../orpc";

const { posts, profiles } = schema;

export const postRouter = {
	list: authed.post.list.handler(({ context, input }) => {
		const pattern = input.query ? `%${input.query.replace(/[\\%_]/g, "")}%` : undefined;
		const { authorId: _, ...columns } = getTableColumns(posts);
		return context.db
			.select({ ...columns, authorName: profiles.nickname })
			.from(posts)
			.innerJoin(profiles, eq(posts.authorId, profiles.id))
			.where(
				and(
					input.category ? eq(posts.category, input.category) : undefined,
					pattern ? or(ilike(posts.title, pattern), ilike(posts.body, pattern)) : undefined,
				),
			)
			.orderBy(desc(posts.createdAt));
	}),
};
