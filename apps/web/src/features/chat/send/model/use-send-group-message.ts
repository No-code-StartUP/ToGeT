import type { GroupRoom } from "@app/contract";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

/** 단체방에 메시지를 보냅니다. 보내자마자 말풍선이 보이도록 단체방 캐시에 먼저 넣습니다. */
export function useSendGroupMessage(partyId: string) {
	const queryClient = useQueryClient();
	const roomKey = orpc.chat.group.queryKey({ input: { partyId } });

	return useMutation(
		orpc.chat.sendGroup.mutationOptions({
			onMutate: async ({ body }) => {
				await queryClient.cancelQueries({ queryKey: roomKey });
				const previous = queryClient.getQueryData<GroupRoom>(roomKey);
				queryClient.setQueryData<GroupRoom>(
					roomKey,
					(room) =>
						room && {
							...room,
							messages: [
								...room.messages,
								{
									id: `pending-${Date.now()}`,
									sender: "me",
									senderName: "",
									body,
									sentAt: new Date().toISOString(),
								},
							],
						},
				);
				return { previous };
			},
			onError: (_error, _input, context) => {
				queryClient.setQueryData(roomKey, context?.previous);
				toast.error("메시지를 보내지 못했어요");
			},
		}),
	);
}
