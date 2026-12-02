import { isDefinedError } from "@orpc/client";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

/** 참여하기. 끝나면 모든 화면(상세, 홈 인원 수)이 새로 고쳐집니다. */
export function useJoinParty() {
	return useMutation(
		orpc.party.join.mutationOptions({
			onSuccess: () => toast.success("모임에 참여했어요"),
			onError: (error) =>
				toast.error(
					isDefinedError(error) && error.code === "FULL"
						? "모집이 마감됐어요"
						: "참여하지 못했어요. 잠시 후 다시 시도해주세요.",
				),
		}),
	);
}

export function useLeaveParty() {
	return useMutation(
		orpc.party.leave.mutationOptions({
			onSuccess: () => toast("참여를 취소했어요"),
			onError: () => toast.error("참여를 취소하지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
}
