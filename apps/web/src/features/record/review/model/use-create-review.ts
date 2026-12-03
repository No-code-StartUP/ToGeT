import { isDefinedError } from "@orpc/client";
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
			onError: (error) =>
				toast.error(
					isDefinedError(error) && error.code === "NOT_VISITED"
						? "다녀온 시설에만 리뷰를 남길 수 있어요"
						: isDefinedError(error) && error.code === "ALREADY_REVIEWED"
							? "이번 방문에는 이미 흔적을 남겼어요"
							: "흔적을 남기지 못했어요. 잠시 후 다시 시도해주세요.",
				),
		}),
	);
}
