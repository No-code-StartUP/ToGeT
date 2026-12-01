import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

/** 모임장과의 대화방을 열고(없으면 만들고) `onOpened(roomId)`를 부릅니다. */
export function useOpenChat(onOpened: (roomId: string) => void) {
	return useMutation(
		orpc.chat.open.mutationOptions({
			onSuccess: ({ roomId }) => onOpened(roomId),
			onError: () => toast.error("대화방을 열지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
}
