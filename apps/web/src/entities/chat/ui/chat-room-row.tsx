import { dayjs } from "@/shared/lib";
import type { ChatRoomSummary } from "../model/types";

/** 대화 목록 한 줄: 상대 이름, 모임 제목, 마지막 메시지와 시각. */
export function ChatRoomRow({ room }: { room: ChatRoomSummary }) {
	return (
		<div className="flex items-center gap-3 rounded-xl bg-card p-3.5">
			<span
				className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-base font-bold"
				aria-hidden
			>
				{room.partnerName.slice(0, 1)}
			</span>
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<div className="flex items-center gap-2">
					<span className="truncate text-sm leading-5 font-bold">{room.partnerName}</span>
					{room.myRole === "host" && (
						<span className="shrink-0 text-[11px] leading-[15px] font-bold text-brand">
							내 모임
						</span>
					)}
					{room.lastMessage && (
						<time
							dateTime={room.lastMessage.sentAt}
							className="ml-auto shrink-0 text-[11px] leading-[15px] text-muted-foreground"
						>
							{dayjs(room.lastMessage.sentAt).fromNow()}
						</time>
					)}
				</div>
				<span className="truncate text-xs leading-[17px] text-muted-foreground">
					{room.party.title}
				</span>
				<span className="truncate text-[13px] leading-[18px]">
					{room.lastMessage
						? `${room.lastMessage.sender === "me" ? "나: " : ""}${room.lastMessage.body}`
						: "아직 나눈 이야기가 없어요"}
				</span>
			</div>
		</div>
	);
}
