import { Users } from "lucide-react";
import { dayjs } from "@/shared/lib";
import type { GroupRoomSummary } from "../model/types";

/** 단체방 목록 한 줄: 모임 제목, 인원, 마지막 메시지와 시각. */
export function GroupRoomRow({ group }: { group: GroupRoomSummary }) {
	const last = group.lastMessage;
	return (
		<div className="flex items-center gap-3 rounded-xl bg-card p-3.5">
			<span
				className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand"
				aria-hidden
			>
				<Users className="size-5" strokeWidth={1.8} />
			</span>
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<div className="flex items-center gap-2">
					<span className="truncate text-sm leading-5 font-bold">{group.party.title}</span>
					<span className="shrink-0 text-xs leading-[17px] text-muted-foreground">
						{group.memberCount}
					</span>
					{last && (
						<time
							dateTime={last.sentAt}
							className="ml-auto shrink-0 text-[11px] leading-[15px] text-muted-foreground"
						>
							{dayjs(last.sentAt).fromNow()}
						</time>
					)}
				</div>
				<span className="truncate text-[13px] leading-[18px]">
					{last
						? `${last.mine ? "나" : last.senderName}: ${last.body}`
						: "단체방이 열렸어요. 먼저 인사해보세요"}
				</span>
			</div>
		</div>
	);
}
