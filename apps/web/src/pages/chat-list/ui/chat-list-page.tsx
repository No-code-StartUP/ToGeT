import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChatRoomRow, useChatRoomsQuery } from "@/entities/chat";
import { Skeleton } from "@/shared/ui";
import { TabLayout } from "@/widgets/tab-layout";

/** 내 대화 목록. 내가 문의한 모임장과, 내 모임에 말을 건 이웃이 최근 순서로 보입니다. */
export const ChatListPage: ActivityComponentType<"ChatListPage"> = () => {
	const { push } = useFlow();
	const { data, isPending, isError } = useChatRoomsQuery();

	return (
		<TabLayout current="ChatListPage">
			<div className="-mx-1 flex flex-col gap-5">
				<h1 className="text-xl leading-[29px] font-bold text-primary">채팅</h1>
				{isPending ? (
					Array.from({ length: 3 }, (_, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
						<Skeleton key={i} className="h-[86px] rounded-xl bg-card" />
					))
				) : isError ? (
					<p className="py-10 text-center text-sm text-muted-foreground">
						대화 목록을 불러오지 못했어요.
					</p>
				) : data.length === 0 ? (
					<p className="rounded-xl bg-card p-4 text-sm text-muted-foreground">
						아직 대화가 없어요. 홈에서 마음에 드는 모임에 문의해보세요.
					</p>
				) : (
					<ul className="flex flex-col gap-2">
						{data.map((room) => (
							<li key={room.id}>
								<button
									type="button"
									className="w-full text-left transition-transform active:scale-[0.99]"
									onClick={() => push("ChatPage", { roomId: room.id })}
								>
									<ChatRoomRow room={room} />
								</button>
							</li>
						))}
					</ul>
				)}
			</div>
		</TabLayout>
	);
};
