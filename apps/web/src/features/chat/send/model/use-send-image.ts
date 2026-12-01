import { chatImageInputSchema } from "@app/contract";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

/**
 * 사진 보내기. 보내기 전에 계약의 규칙(10MB 이하, JPG·PNG·WEBP·GIF)으로 먼저 확인해서,
 * 맞지 않으면 올리지 않고 바로 알려줍니다.
 */
export function useSendImage(roomId: string) {
	const mutation = useMutation(
		orpc.chat.sendImage.mutationOptions({
			onError: () => toast.error("사진을 보내지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
	const send = (file: File) => {
		const checked = chatImageInputSchema.safeParse({ roomId, file });
		if (!checked.success) {
			toast.error(checked.error.issues[0]?.message ?? "보낼 수 없는 파일이에요");
			return;
		}
		mutation.mutate({ roomId, file });
	};
	return { send, isPending: mutation.isPending };
}
