import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

export function useCreateParty(onCreated: () => void) {
	return useMutation(
		orpc.party.create.mutationOptions({
			onSuccess: () => {
				toast.success("모임 글을 올렸어요");
				onCreated();
			},
			onError: () => toast.error("모임 글을 올리지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
}
