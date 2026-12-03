import { isDefinedError } from "@orpc/client";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

/** 참여하기(바로 참여) 또는 참여 신청(승인제). 끝나면 모든 화면이 새로 고쳐집니다. */
export function useJoinParty(onDone?: () => void) {
	return useMutation(
		orpc.party.join.mutationOptions({
			onSuccess: (detail) => {
				toast.success(detail.myRole === "pending" ? "참여를 신청했어요" : "모임에 참여했어요");
				onDone?.();
			},
			onError: (error) =>
				toast.error(
					isDefinedError(error) && error.code === "FULL"
						? "모집이 마감됐어요"
						: isDefinedError(error) && error.code === "REJECTED"
							? "이번 모임은 함께하기 어려워요"
							: "참여하지 못했어요. 잠시 후 다시 시도해주세요.",
				),
		}),
	);
}

/** 참여 취소. 신청 중이면 신청을 거둡니다. */
export function useLeaveParty() {
	return useMutation(
		orpc.party.leave.mutationOptions({
			onSuccess: (detail) => toast(detail.myRole === "none" ? "취소했어요" : "참여를 취소했어요"),
			onError: () => toast.error("취소하지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
}

/** 모임장이 신청을 확정합니다. */
export function useApproveRequest() {
	return useMutation(
		orpc.party.approve.mutationOptions({
			onSuccess: () => toast.success("참여를 확정했어요"),
			onError: (error) =>
				toast.error(
					isDefinedError(error) && error.code === "FULL"
						? "자리가 다 찼어요"
						: "확정하지 못했어요. 잠시 후 다시 시도해주세요.",
				),
		}),
	);
}

/** 모임장이 신청을 거절합니다. */
export function useRejectRequest() {
	return useMutation(
		orpc.party.reject.mutationOptions({
			onSuccess: () => toast("신청을 거절했어요"),
			onError: () => toast.error("거절하지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
}
