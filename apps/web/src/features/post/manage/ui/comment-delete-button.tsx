import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { orpc } from "@/shared/api";
import { ConfirmDialog } from "@/shared/ui";

type CommentDeleteButtonProps = {
	postId: string;
	commentId: string;
};

/** 내 댓글 옆의 "삭제". 한 번 더 물어본 뒤 지웁니다. */
export function CommentDeleteButton({ postId, commentId }: CommentDeleteButtonProps) {
	const [confirming, setConfirming] = useState(false);
	const { mutate, isPending } = useMutation(
		orpc.post.removeComment.mutationOptions({
			onSuccess: () => {
				setConfirming(false);
				toast.success("댓글을 지웠어요");
			},
			onError: () => toast.error("댓글을 지우지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
	return (
		<>
			<button
				type="button"
				className="text-xs leading-[17px] text-muted-foreground underline-offset-2 hover:underline"
				onClick={() => setConfirming(true)}
			>
				삭제
			</button>
			<ConfirmDialog
				open={confirming}
				onOpenChange={setConfirming}
				title="댓글을 지울까요?"
				confirmLabel={isPending ? "지우는 중…" : "삭제"}
				pending={isPending}
				onConfirm={() => mutate({ postId, id: commentId })}
			/>
		</>
	);
}
