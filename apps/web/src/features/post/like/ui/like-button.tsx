import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import type { Comment, Post } from "@/entities/post";
import { orpc } from "@/shared/api";
import { cn } from "@/shared/lib";

/** 공감 버튼. 누르자마자 숫자가 바뀌고(낙관적 업데이트), 실패하면 되돌립니다. */
export function LikeButton({ post }: { post: Post }) {
	const queryClient = useQueryClient();
	const key = orpc.post.get.queryKey({ input: { id: post.id } });
	type Detail = { post: Post; comments: Comment[] };

	const { mutate, isPending } = useMutation(
		orpc.post.toggleLike.mutationOptions({
			onMutate: async () => {
				await queryClient.cancelQueries({ queryKey: key });
				const previous = queryClient.getQueryData<Detail>(key);
				queryClient.setQueryData<Detail>(
					key,
					(d) =>
						d && {
							...d,
							post: {
								...d.post,
								likedByMe: !d.post.likedByMe,
								likeCount: d.post.likeCount + (d.post.likedByMe ? -1 : 1),
							},
						},
				);
				return { previous };
			},
			onError: (_e, _v, context) => {
				queryClient.setQueryData(key, context?.previous);
				toast.error("공감하지 못했어요");
			},
		}),
	);

	return (
		<button
			type="button"
			aria-pressed={post.likedByMe}
			disabled={isPending}
			onClick={() => mutate({ id: post.id })}
			className={cn(
				"flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] leading-[18px] font-medium transition-colors",
				post.likedByMe ? "bg-brand/10 text-brand" : "bg-secondary text-foreground",
			)}
		>
			<Heart
				className={cn("size-4", post.likedByMe && "fill-current")}
				strokeWidth={1.8}
				aria-hidden
			/>
			공감 {post.likeCount}
		</button>
	);
}
