import { useState } from "react";
import { cn, dayjs } from "@/shared/lib";
import type { ChatMessage } from "../model/types";

type MessageBubbleProps = {
	/** 1:1 대화방 메시지 또는 단체방 메시지(사진 없음). */
	message: Pick<ChatMessage, "sender" | "body" | "sentAt"> & { imageUrl?: string | null };
	/** 상대 메시지 위에 붙는 이름. 연속된 메시지에서는 넘기지 않습니다. */
	senderName?: string;
};

/** 말풍선 하나와 보낸 시각. 내 메시지는 오른쪽, 상대 메시지는 왼쪽입니다. */
export function MessageBubble({ message, senderName }: MessageBubbleProps) {
	const mine = message.sender === "me";
	// 서명된 주소는 불러올 때마다 바뀌어서, 처음 받은 주소를 붙잡아 같은 사진을 다시 받지 않습니다.
	const [imageUrl] = useState(message.imageUrl ?? null);
	return (
		<div className={cn("flex flex-col gap-1.5", mine ? "items-end" : "items-start")}>
			{senderName && (
				<span className="text-xs leading-[17px] font-semibold text-foreground/80">
					{senderName}
				</span>
			)}
			<div className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
				{imageUrl ? (
					<a href={imageUrl} target="_blank" rel="noopener noreferrer" className="block">
						<img
							src={imageUrl}
							alt={mine ? "내가 보낸 사진" : "받은 사진"}
							className="max-h-[260px] max-w-[220px] rounded-2xl bg-muted object-cover"
						/>
					</a>
				) : (
					<p
						className={cn(
							"max-w-[290px] rounded-2xl px-3.5 py-3 text-sm leading-[22px] font-medium break-keep whitespace-pre-wrap [overflow-wrap:anywhere]",
							mine ? "bg-brand text-brand-foreground" : "bg-card text-foreground",
						)}
					>
						{message.body || "사진을 불러오지 못했어요"}
					</p>
				)}
				<time
					dateTime={message.sentAt}
					className="shrink-0 text-[11px] leading-[15px] text-muted-foreground"
				>
					{dayjs(message.sentAt).format("A h:mm")}
				</time>
			</div>
		</div>
	);
}
