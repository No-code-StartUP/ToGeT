import { oc } from "@orpc/contract";
import { z } from "zod";

/** 커뮤니티 게시판 분류. */
export const postCategorySchema = z.enum(["chat", "tip", "question", "review"], {
	message: "글 분류를 골라주세요",
});

export type PostCategory = z.infer<typeof postCategorySchema>;

/** 공공시설 이야기와 꿀팁을 나누는 커뮤니티 글. */
export const postSchema = z.object({
	id: z.string(),
	category: postCategorySchema,
	title: z.string().trim().min(1, "제목을 입력해주세요").max(60, "60자 이내로 입력해주세요"),
	body: z.string().trim().min(1, "내용을 입력해주세요").max(2000, "2000자 이내로 입력해주세요"),
	authorName: z.string(),
	/** 내가 쓴 글인지. */
	isMine: z.boolean(),
	likeCount: z.number().int().min(0),
	/** 내가 공감했는지. */
	likedByMe: z.boolean(),
	commentCount: z.number().int().min(0),
	createdAt: z.iso.datetime(),
});

export type Post = z.infer<typeof postSchema>;

export const postCreateInputSchema = postSchema.pick({ category: true, title: true, body: true });

export const commentSchema = z.object({
	id: z.string(),
	authorName: z.string(),
	isMine: z.boolean(),
	body: z.string().trim().min(1, "댓글을 입력해주세요").max(500, "500자 이내로 입력해주세요"),
	createdAt: z.iso.datetime(),
});

export type Comment = z.infer<typeof commentSchema>;

export const commentCreateInputSchema = commentSchema
	.pick({ body: true })
	.extend({ postId: z.string() });

/** 글 목록 정렬. latest: 새 글 순, likes: 공감 많은 순, comments: 댓글 많은 순. */
export const postSortSchema = z.enum(["latest", "likes", "comments"]);
export type PostSort = z.infer<typeof postSortSchema>;

const postNotFound = { NOT_FOUND: { message: "Post not found" } };
/** 글·댓글을 고치거나 지울 수 있는 사람은 쓴 사람뿐입니다. */
const authorOnly = {
	...postNotFound,
	NOT_AUTHOR: { status: 403, message: "Only the author can do this" },
} as const;

export const postUpdateInputSchema = postCreateInputSchema.extend({ id: z.string() });

export const postContract = {
	list: oc
		.route({ method: "GET", path: "/posts", summary: "List posts", tags: ["posts"] })
		.input(
			z.object({
				category: postCategorySchema.optional(),
				/** 제목이나 본문에 들어간 글자. */
				query: z.string().trim().max(50).optional(),
				sort: postSortSchema.default("latest"),
			}),
		)
		.output(z.array(postSchema)),
	create: oc
		.route({ method: "POST", path: "/posts", summary: "Write a post", tags: ["posts"] })
		.input(postCreateInputSchema)
		.output(postSchema),
	/** 글과 댓글(오래된 순). */
	get: oc
		.route({ method: "GET", path: "/posts/{id}", summary: "A post with comments", tags: ["posts"] })
		.errors(postNotFound)
		.input(z.object({ id: z.string() }))
		.output(z.object({ post: postSchema, comments: z.array(commentSchema) })),
	comment: oc
		.route({
			method: "POST",
			path: "/posts/{postId}/comments",
			summary: "Write a comment",
			tags: ["posts"],
		})
		.errors(postNotFound)
		.input(commentCreateInputSchema)
		.output(commentSchema),
	/** 내 글 고치기(분류·제목·내용). */
	update: oc
		.route({ method: "PATCH", path: "/posts/{id}", summary: "Edit my post", tags: ["posts"] })
		.errors(authorOnly)
		.input(postUpdateInputSchema)
		.output(postSchema),
	/** 내 글 지우기. 댓글과 공감도 함께 지워집니다. */
	remove: oc
		.route({ method: "DELETE", path: "/posts/{id}", summary: "Delete my post", tags: ["posts"] })
		.errors(authorOnly)
		.input(z.object({ id: z.string() }))
		.output(z.object({ id: z.string() })),
	/** 내 댓글 지우기. */
	removeComment: oc
		.route({
			method: "DELETE",
			path: "/posts/{postId}/comments/{id}",
			summary: "Delete my comment",
			tags: ["posts"],
		})
		.errors(authorOnly)
		.input(z.object({ postId: z.string(), id: z.string() }))
		.output(z.object({ id: z.string() })),
	/** 공감 누르기/취소(누를 때마다 바뀜). */
	toggleLike: oc
		.route({ method: "POST", path: "/posts/{id}/like", summary: "Like or unlike", tags: ["posts"] })
		.errors(postNotFound)
		.input(z.object({ id: z.string() }))
		.output(z.object({ liked: z.boolean(), likeCount: z.number().int().min(0) })),
};
