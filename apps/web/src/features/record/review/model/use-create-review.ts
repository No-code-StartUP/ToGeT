import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

export function useCreateReview(onCreated: () => void) {
	return useMutation(
		orpc.record.createReview.mutationOptions({
			onSuccess: () => {
				toast.success("시설에 흔적을 남겼어요");
				onCreated();
			},
			onError: () => toast.error("흔적을 남기지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
}
