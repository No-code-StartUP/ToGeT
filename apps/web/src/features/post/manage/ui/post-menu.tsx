import { useMutation } from "@tanstack/react-query";
import { Ellipsis } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { orpc } from "@/shared/api";
import {
	ConfirmDialog,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/shared/ui";

type PostMenuProps = {
	postId: string;
	onEdit: () => void;
	onDeleted: () => void;
};

/** 내 글의 ⋯ 메뉴: 고치기, 지우기(한 번 더 물어봄). */
export function PostMenu({ postId, onEdit, onDeleted }: PostMenuProps) {
	const [confirming, setConfirming] = useState(false);
	const { mutate, isPending } = useMutation(
		orpc.post.remove.mutationOptions({
			onSuccess: () => {
				setConfirming(false);
				toast.success("글을 지웠어요");
				onDeleted();
			},
			onError: () => toast.error("글을 지우지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger aria-label="글 메뉴">
					<Ellipsis className="size-6 text-muted-foreground" strokeWidth={1.8} aria-hidden />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuItem onClick={onEdit}>수정하기</DropdownMenuItem>
					<DropdownMenuItem variant="destructive" onClick={() => setConfirming(true)}>
						삭제하기
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<ConfirmDialog
				open={confirming}
				onOpenChange={setConfirming}
				title="글을 지울까요?"
				description="댓글과 좋아요도 함께 사라지고 되돌릴 수 없어요."
				confirmLabel={isPending ? "지우는 중…" : "삭제"}
				pending={isPending}
				onConfirm={() => mutate({ id: postId })}
			/>
		</>
	);
}
