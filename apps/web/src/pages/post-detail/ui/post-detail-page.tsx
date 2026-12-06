import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { postCategoryLabels, usePostQuery } from "@/entities/post";
import { CommentComposer } from "@/features/post/comment";
import { LikeButton } from "@/features/post/like";
import { CommentDeleteButton, PostMenu } from "@/features/post/manage";
import { dayjs } from "@/shared/lib";
import { Skeleton } from "@/shared/ui";

export const PostDetailPage: ActivityComponentType<"PostDetailPage"> = ({ params }) => {
	const { pop, push } = useFlow();
	const { data, isPending, isError } = usePostQuery(params.postId);
	const scrollRef = useRef<HTMLDivElement>(null);
	const commentCount = data?.comments.length;
	const shownCount = useRef<number | undefined>(undefined);
	// 댓글이 늘면(내가 방금 단 댓글) 맨 아래로 내려 새 댓글이 보이게 합니다. 처음 열 때는 그대로 둡니다.
	useEffect(() => {
		if (
			shownCount.current !== undefined &&
			commentCount !== undefined &&
			commentCount > shownCount.current
		) {
			scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
		}
		shownCount.current = commentCount;
	}, [commentCount]);

	return (
		<AppScreen backgroundColor="var(--background)">
			<div className="flex h-full flex-col">
				<header className="flex h-20 shrink-0 items-center gap-3 bg-card px-4">
					<button type="button" aria-label="뒤로" onClick={() => pop()}>
						<ChevronLeft className="size-6 text-primary" strokeWidth={1.8} aria-hidden />
					</button>
					<h1 className="flex-1 text-lg leading-[25px] font-bold text-primary">커뮤니티</h1>
					{data?.post.isMine && (
						<PostMenu
							postId={data.post.id}
							onEdit={() => push("PostEditPage", { postId: data.post.id })}
							onDeleted={() => pop()}
						/>
					)}
				</header>

				{isPending ? (
					<div className="flex flex-col gap-4 p-5">
						<Skeleton className="h-[200px] rounded-2xl bg-card" />
					</div>
				) : isError ? (
					<p className="flex-1 py-10 text-center text-sm text-muted-foreground">
						글을 불러오지 못했어요.
					</p>
				) : (
					<>
						<div
							ref={scrollRef}
							className="relative flex flex-1 flex-col gap-5 overflow-y-auto p-5"
						>
							<article className="flex flex-col gap-3 rounded-2xl bg-card p-4">
								<span className="text-[11px] leading-[15px] font-bold text-brand/50">
									{postCategoryLabels[data.post.category]}
								</span>
								<h2 className="text-xl leading-[29px] font-bold [overflow-wrap:anywhere]">
									{data.post.title}
								</h2>
								<p className="text-xs leading-[17px] text-muted-foreground">
									{data.post.authorName} · {dayjs(data.post.createdAt).fromNow()}
								</p>
								<p className="text-sm leading-[22px] whitespace-pre-wrap break-keep [overflow-wrap:anywhere]">
									{data.post.body}
								</p>
								<div>
									<LikeButton post={data.post} />
								</div>
							</article>

							<section className="flex flex-col gap-3" aria-labelledby="comments-title">
								<h3 id="comments-title" className="text-lg leading-[25px] font-bold">
									댓글 {data.comments.length}
								</h3>
								{data.comments.length === 0 ? (
									<p className="rounded-xl bg-card p-4 text-sm text-muted-foreground">
										첫 댓글을 남겨보세요.
									</p>
								) : (
									<ul className="flex flex-col gap-2">
										{data.comments.map((comment) => (
											<li key={comment.id} className="flex flex-col gap-1 rounded-xl bg-card p-3.5">
												<div className="flex items-center justify-between gap-2">
													<span className="text-xs leading-[17px] text-muted-foreground">
														<b className="font-bold text-foreground">{comment.authorName}</b>
														{comment.isMine && " (나)"} · {dayjs(comment.createdAt).fromNow()}
													</span>
													{comment.isMine && (
														<CommentDeleteButton postId={data.post.id} commentId={comment.id} />
													)}
												</div>
												<p className="text-sm leading-5 whitespace-pre-wrap break-keep [overflow-wrap:anywhere]">
													{comment.body}
												</p>
											</li>
										))}
									</ul>
								)}
							</section>
						</div>
						<CommentComposer postId={data.post.id} />
					</>
				)}
			</div>
		</AppScreen>
	);
};
