import { commentSchema } from "@app/contract";
import { useMutation } from "@tanstack/react-query";
import { ArrowUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { orpc } from "@/shared/api";
import { cn } from "@/shared/lib";

/** 글 상세 맨 아래 댓글 입력줄. */
export function CommentComposer({ postId }: { postId: string }) {
	const [body, setBody] = useState("");
	const { mutate, isPending } = useMutation(
		orpc.post.comment.mutationOptions({
			onSuccess: () => setBody(""),
			onError: () => toast.error("댓글을 달지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
	const valid = commentSchema.shape.body.safeParse(body).success;

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				if (valid && !isPending) mutate({ postId, body: body.trim() });
			}}
			className="flex shrink-0 items-center gap-3 border-t border-border bg-card px-3.5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]"
		>
			<input
				aria-label="댓글"
				placeholder="댓글을 남겨주세요"
				value={body}
				maxLength={500}
				onChange={(e) => setBody(e.target.value)}
				onKeyDown={(e) => {
					// 한글을 조합하는 중에 Enter를 누르면 마지막 글자가 빠진 채 보내지지 않게 막습니다.
					if (e.key === "Enter" && e.nativeEvent.isComposing) e.preventDefault();
				}}
				className="h-12 min-w-0 flex-1 rounded-xl bg-background px-3.5 text-sm leading-5 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
			/>
			<button
				type="submit"
				aria-label="댓글 달기"
				disabled={!valid || isPending}
				className={cn(
					"flex h-11 w-10 shrink-0 items-center justify-center rounded-[10px] transition-colors",
					valid ? "bg-brand" : "bg-muted-foreground",
				)}
			>
				<ArrowUp className="size-6 text-white" strokeWidth={1.8} aria-hidden />
			</button>
		</form>
	);
}
