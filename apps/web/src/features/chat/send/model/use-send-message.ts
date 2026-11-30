import type { ChatRoom } from "@app/contract";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

/** 메시지를 보냅니다. 보내자마자 말풍선이 보이도록 대화방 캐시에 먼저 넣습니다. */
export function useSendMessage(partyId: string) {
	const queryClient = useQueryClient();
	const roomKey = orpc.chat.room.queryKey({ input: { partyId } });

	return useMutation(
		orpc.chat.send.mutationOptions({
			onMutate: async ({ roomId, body }) => {
				await queryClient.cancelQueries({ queryKey: roomKey });
				const previous = queryClient.getQueryData<ChatRoom>(roomKey);
				queryClient.setQueryData<ChatRoom>(
					roomKey,
					(room) =>
						room && {
							...room,
							messages: [
								...room.messages,
								{
									id: `pending-${Date.now()}`,
									roomId,
									sender: "me",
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
