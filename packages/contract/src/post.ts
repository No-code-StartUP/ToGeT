import { oc } from "@orpc/contract";
import { z } from "zod";

/** 커뮤니티 게시판 분류. */
export const postCategorySchema = z.enum(["chat", "tip", "question", "review"]);

export type PostCategory = z.infer<typeof postCategorySchema>;

/** 공공시설 이야기와 꿀팁을 나누는 커뮤니티 글. */
export const postSchema = z.object({
	id: z.string(),
	category: postCategorySchema,
	title: z.string(),
	body: z.string(),
	authorName: z.string(),
	likeCount: z.number().int().min(0),
	commentCount: z.number().int().min(0),
	createdAt: z.iso.datetime(),
});

export type Post = z.infer<typeof postSchema>;

export const postContract = {
	list: oc
		.route({ method: "GET", path: "/posts", summary: "List posts", tags: ["posts"] })
		.input(
			z.object({
				category: postCategorySchema.optional(),
				/** 제목이나 본문에 들어간 글자. */
				query: z.string().trim().max(50).optional(),
			}),
		)
		.output(z.array(postSchema)),
};
