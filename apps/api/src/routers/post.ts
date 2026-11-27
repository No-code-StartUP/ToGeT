import { and, desc, eq, like, or } from "drizzle-orm";
import { schema } from "../db";
import { os } from "../orpc";

const { posts } = schema;

export const postRouter = {
	list: os.post.list.handler(({ context, input }) => {
		const pattern = input.query ? `%${input.query.replace(/[%_]/g, "")}%` : undefined;
		return context.db
			.select()
			.from(posts)
			.where(
				and(
					input.category ? eq(posts.category, input.category) : undefined,
					pattern ? or(like(posts.title, pattern), like(posts.body, pattern)) : undefined,
				),
			)
			.orderBy(desc(posts.createdAt));
	}),
};
