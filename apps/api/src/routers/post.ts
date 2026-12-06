import { and, asc, desc, eq, getTableColumns, ilike, or, sql } from "drizzle-orm";
import { type Db, schema } from "../db";
import { authed } from "../orpc";

const { postComments, postLikes, posts, profiles } = schema;

/** 글 행에 작성자 닉네임, 내 글인지, 내가 공감했는지를 붙여 계약의 `Post` 모양으로. */
function selectPosts(db: Db, userId: string) {
	const { authorId, ...columns } = getTableColumns(posts);
	return db
		.select({
			...columns,
			authorName: profiles.nickname,
			isMine: sql<boolean>`${authorId} = ${userId}`,
			likedByMe: sql<boolean>`exists (
				select 1 from ${postLikes}
				where ${postLikes.postId} = ${posts.id} and ${postLikes.userId} = ${userId}
			)`,
		})
		.from(posts)
		.innerJoin(profiles, eq(authorId, profiles.id));
}

/** 글을 쓴 사람 id. 글이 없으면 null. */
async function postAuthor(db: Db, id: string) {
	const [row] = await db.select({ authorId: posts.authorId }).from(posts).where(eq(posts.id, id));
	return row?.authorId ?? null;
}

async function postExists(db: Db, id: string) {
	const [row] = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, id));
	return !!row;
}

export const postRouter = {
	list: authed.post.list.handler(({ context, input }) => {
		const pattern = input.query ? `%${input.query.replace(/[\\%_]/g, "")}%` : undefined;
		return selectPosts(context.db, context.userId)
			.where(
				and(
					input.category ? eq(posts.category, input.category) : undefined,
					pattern ? or(ilike(posts.title, pattern), ilike(posts.body, pattern)) : undefined,
				),
			)
			.orderBy(
				...{
					latest: [desc(posts.createdAt)],
					likes: [desc(posts.likeCount), desc(posts.createdAt)],
					comments: [desc(posts.commentCount), desc(posts.createdAt)],
				}[input.sort],
			);
	}),

	create: authed.post.create.handler(async ({ context, input }) => {
		const [inserted] = await context.db
			.insert(posts)
			.values({ ...input, authorId: context.userId })
			.returning({ id: posts.id });
		if (!inserted) throw new Error("Insert returned no row");
		const [post] = await selectPosts(context.db, context.userId).where(eq(posts.id, inserted.id));
		if (!post) throw new Error("Inserted post not found");
		return post;
	}),

	get: authed.post.get.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const [post] = await selectPosts(db, userId).where(eq(posts.id, input.id));
		if (!post) throw errors.NOT_FOUND();
		const comments = await db
			.select({
				id: postComments.id,
				authorName: profiles.nickname,
				isMine: sql<boolean>`${postComments.authorId} = ${userId}`,
				body: postComments.body,
				createdAt: postComments.createdAt,
			})
			.from(postComments)
			.innerJoin(profiles, eq(postComments.authorId, profiles.id))
			.where(eq(postComments.postId, input.id))
			.orderBy(asc(postComments.createdAt));
		return { post, comments };
	}),

	comment: authed.post.comment.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		if (!(await postExists(db, input.postId))) throw errors.NOT_FOUND();
		const id = await db.transaction(async (tx) => {
			const [row] = await tx
				.insert(postComments)
				.values({ postId: input.postId, authorId: userId, body: input.body })
				.returning({ id: postComments.id });
			await tx
				.update(posts)
				.set({ commentCount: sql`${posts.commentCount} + 1` })
				.where(eq(posts.id, input.postId));
			return row?.id;
		});
		const [comment] = await db
			.select({
				id: postComments.id,
				authorName: profiles.nickname,
				isMine: sql<boolean>`true`,
				body: postComments.body,
				createdAt: postComments.createdAt,
			})
			.from(postComments)
			.innerJoin(profiles, eq(postComments.authorId, profiles.id))
			.where(eq(postComments.id, id ?? ""));
		if (!comment) throw new Error("Inserted comment not found");
		return comment;
	}),

	update: authed.post.update.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const author = await postAuthor(db, input.id);
		if (!author) throw errors.NOT_FOUND();
		if (author !== userId) throw errors.NOT_AUTHOR();
		const { id, ...fields } = input;
		await db.update(posts).set(fields).where(eq(posts.id, id));
		const [post] = await selectPosts(db, userId).where(eq(posts.id, id));
		if (!post) throw errors.NOT_FOUND();
		return post;
	}),

	remove: authed.post.remove.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const author = await postAuthor(db, input.id);
		if (!author) throw errors.NOT_FOUND();
		if (author !== userId) throw errors.NOT_AUTHOR();
		// 댓글과 공감은 외래 키(on delete cascade)로 함께 지워집니다.
		await db.delete(posts).where(eq(posts.id, input.id));
		return { id: input.id };
	}),

	removeComment: authed.post.removeComment.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		const [comment] = await db
			.select({ authorId: postComments.authorId })
			.from(postComments)
			.where(and(eq(postComments.id, input.id), eq(postComments.postId, input.postId)));
		if (!comment) throw errors.NOT_FOUND();
		if (comment.authorId !== userId) throw errors.NOT_AUTHOR();
		await db.transaction(async (tx) => {
			await tx.delete(postComments).where(eq(postComments.id, input.id));
			await tx
				.update(posts)
				.set({ commentCount: sql`greatest(${posts.commentCount} - 1, 0)` })
				.where(eq(posts.id, input.postId));
		});
		return { id: input.id };
	}),

	toggleLike: authed.post.toggleLike.handler(async ({ context, input, errors }) => {
		const { db, userId } = context;
		if (!(await postExists(db, input.id))) throw errors.NOT_FOUND();
		return db.transaction(async (tx) => {
			const removed = await tx
				.delete(postLikes)
				.where(and(eq(postLikes.postId, input.id), eq(postLikes.userId, userId)))
				.returning({ postId: postLikes.postId });
			const liked = removed.length === 0;
			if (liked) {
				await tx.insert(postLikes).values({ postId: input.id, userId }).onConflictDoNothing();
			}
			const [post] = await tx
				.update(posts)
				.set({
					likeCount: liked ? sql`${posts.likeCount} + 1` : sql`greatest(${posts.likeCount} - 1, 0)`,
				})
				.where(eq(posts.id, input.id))
				.returning({ likeCount: posts.likeCount });
			return { liked, likeCount: post?.likeCount ?? 0 };
		});
	}),
};
