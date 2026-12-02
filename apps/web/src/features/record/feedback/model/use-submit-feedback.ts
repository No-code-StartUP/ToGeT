import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

/** 함께한 사람들에게 칭찬·아쉬움·노쇼를 보냅니다. */
export function useSubmitFeedback(onDone: () => void) {
	return useMutation(
		orpc.feedback.submit.mutationOptions({
			onSuccess: () => {
				toast.success("도장을 보냈어요");
				onDone();
			},
			onError: () => toast.error("보내지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
}
