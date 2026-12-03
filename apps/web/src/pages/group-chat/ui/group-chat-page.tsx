import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { Fragment, useEffect, useRef } from "react";
import {
	type GroupRoom,
	MessageBubble,
	useGroupRealtime,
	useGroupRoomQuery,
} from "@/entities/chat";
import { useFacilityQuery } from "@/entities/facility";
import { formatPartyDay } from "@/entities/party";
import { GroupMessageComposer } from "@/features/chat/send";
import { dayjs } from "@/shared/lib";
import { PhotoThumb, Skeleton } from "@/shared/ui";

/** 모임 단체방. 모임장과 확정된 참여자만 들어옵니다. */
export const GroupChatPage: ActivityComponentType<"GroupChatPage"> = ({ params }) => {
	const { pop } = useFlow();
	const { data: room, isPending, isError } = useGroupRoomQuery(params.partyId);
	useGroupRealtime(params.partyId);

	return (
		<AppScreen backgroundColor="var(--background)">
			<div className="flex h-full flex-col">
				<header className="flex h-20 shrink-0 items-center gap-3 bg-card px-4">
					<button type="button" aria-label="뒤로" onClick={() => pop()}>
						<ChevronLeft className="size-6 text-primary" strokeWidth={1.8} aria-hidden />
					</button>
					<div className="min-w-0 flex-1">
						<h1 className="truncate text-lg leading-[25px] font-bold text-primary">
							{room?.party.title ?? " "}
						</h1>
						<p className="truncate text-xs leading-[17px] text-muted-foreground">
							{room ? `단체방 · ${room.members.map((m) => m.nickname).join(", ")}` : " "}
						</p>
					</div>
				</header>

				{isPending ? (
					<div className="flex-1 p-4">
						<Skeleton className="h-[84px] rounded-2xl bg-card" />
					</div>
				) : isError ? (
					<p className="flex-1 py-10 text-center text-sm text-muted-foreground">
						단체방은 모임장과 참여가 확정된 이웃만 볼 수 있어요.
					</p>
				) : (
					<>
						<GroupThread room={room} />
						<GroupMessageComposer partyId={room.party.id} />
					</>
				)}
			</div>
		</AppScreen>
	);
};

function GroupThread({ room }: { room: GroupRoom }) {
	const { push } = useFlow();
	const bottomRef = useRef<HTMLDivElement>(null);
	const count = room.messages.length;

	// 새 메시지가 생기면 맨 아래로 내립니다.
	useEffect(() => {
		if (count > 0) bottomRef.current?.scrollIntoView({ block: "end" });
	}, [count]);

	const { party } = room;
	const { data: facility } = useFacilityQuery(party.facilityId);

	return (
		<div className="relative flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-6">
			<button
				type="button"
				onClick={() => push("PartyDetailPage", { partyId: party.id })}
				className="flex items-center gap-3 rounded-2xl bg-card p-3.5 text-left"
			>
				{facility?.photoUrl ? (
					<PhotoThumb src={facility.photoUrl} alt={party.place} />
				) : (
					<MapPin className="size-5 shrink-0 text-brand" strokeWidth={1.8} aria-hidden />
				)}
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<span className="truncate text-[15px] leading-[21px] font-medium">
						{room.meetingPoint ?? party.place}
					</span>
					<span className="truncate text-xs leading-[17px] text-muted-foreground">
						{formatPartyDay(party.startsAt)} {dayjs(party.startsAt).format("HH:mm")} ·{" "}
						{room.meetingPoint ? party.place : `${party.memberCount}명`}
					</span>
				</div>
				<ChevronRight
					className="size-[18px] shrink-0 text-muted-foreground"
					strokeWidth={1.8}
					aria-hidden
				/>
			</button>

			{count === 0 && (
				<p className="py-6 text-center text-sm leading-5 text-muted-foreground">
					함께하는 이웃 {room.members.length}명이 모였어요. 먼저 인사해보세요.
				</p>
			)}

			<ol className="flex flex-col gap-4">
				{room.messages.map((message, i) => {
					const previous = room.messages[i - 1];
					const newDay = !previous || !dayjs(previous.sentAt).isSame(message.sentAt, "day");
					const showName =
						message.sender === "partner" &&
						(newDay ||
							previous?.sender !== "partner" ||
							previous.senderName !== message.senderName);
					return (
						<Fragment key={message.id}>
							{newDay && (
								<li className="pt-2 text-center text-xs leading-[17px] text-muted-foreground">
									{dayjs(message.sentAt).format("M월 D일 dddd")}
								</li>
							)}
							<li>
								<MessageBubble
									message={message}
									senderName={showName ? message.senderName : undefined}
								/>
							</li>
						</Fragment>
					);
				})}
			</ol>
			<div ref={bottomRef} />
		</div>
	);
}
