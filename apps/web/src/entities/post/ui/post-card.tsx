import { dayjs } from "@/shared/lib";
import { postCategoryLabels } from "../model/category";
import type { Post } from "../model/types";

export function PostCard({ post }: { post: Post }) {
	return (
		<article className="flex flex-col gap-[7px] rounded-[14px] bg-card p-3.5">
			<span className="text-[11px] leading-[15px] font-bold text-brand/50">
				{postCategoryLabels[post.category]}
			</span>
			<h3 className="text-base leading-[22px] font-bold [overflow-wrap:anywhere]">{post.title}</h3>
			<p className="truncate text-xs leading-[17px] text-muted-foreground">{post.body}</p>
			<div className="flex justify-between gap-2 text-[11px] leading-[15px] text-muted-foreground">
				<span>
					{post.authorName} · {dayjs(post.createdAt).fromNow()}
				</span>
				<span className="whitespace-pre">
					공감 {post.likeCount} · 댓글 {post.commentCount}
				</span>
			</div>
		</article>
	);
}
