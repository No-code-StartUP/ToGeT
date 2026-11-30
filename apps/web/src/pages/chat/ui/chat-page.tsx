import { isDefinedError } from "@orpc/client";
import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";
import { Fragment, useEffect, useRef } from "react";
import { toast } from "sonner";
import { type ChatRoom, MessageBubble, useChatRoomQuery } from "@/entities/chat";
import { FacilityInfo, useFacilityQuery } from "@/entities/facility";
import { formatPartyDay } from "@/entities/party";
import { MessageComposer } from "@/features/chat/send";
import { dayjs } from "@/shared/lib";
import { Chip, Dialog, DialogContent, DialogTitle, DialogTrigger, Skeleton } from "@/shared/ui";

const comingSoon = () => toast("곧 쓸 수 있어요");

export const ChatPage: ActivityComponentType<"ChatPage"> = ({ params }) => {
	const { pop } = useFlow();
	const { data: room, isPending, isError, error } = useChatRoomQuery(params.partyId);

	return (
		<AppScreen backgroundColor="var(--background)">
			<div className="flex h-full flex-col">
				<header className="flex h-20 shrink-0 items-center gap-3 bg-card px-4">
					<button type="button" aria-label="뒤로" onClick={() => pop()}>
						<ChevronLeft className="size-6 text-primary" strokeWidth={1.8} aria-hidden />
					</button>
					<div className="min-w-0 flex-1">
						<h1 className="truncate text-lg leading-[25px] font-bold text-primary">
							{room?.partnerName ?? " "}
						</h1>
						<p className="truncate text-xs leading-[17px] text-muted-foreground">
							{room?.partnerIntro}
						</p>
					</div>
					<button type="button" aria-label="더 보기" onClick={comingSoon}>
						<Ellipsis className="size-6 text-muted-foreground" strokeWidth={1.8} aria-hidden />
					</button>
				</header>

				{isPending ? (
					<div className="flex-1 p-4">
						<Skeleton className="h-[84px] rounded-2xl bg-card" />
					</div>
				) : isError ? (
					<p className="flex-1 py-10 text-center text-sm text-muted-foreground">
						{isDefinedError(error) && error.code === "OWN_PARTY"
							? "내가 연 모임에는 대화방이 없어요."
							: "대화방을 열지 못했어요."}
					</p>
				) : (
					<>
						<ChatThread room={room} />
						<MessageComposer partyId={params.partyId} roomId={room.id} />
					</>
				)}
			</div>
		</AppScreen>
	);
};

function ChatThread({ room }: { room: ChatRoom }) {
	const bottomRef = useRef<HTMLDivElement>(null);
	const count = room.messages.length;

	// 새 메시지가 생기면 맨 아래로 내립니다.
	useEffect(() => {
		if (count > 0) bottomRef.current?.scrollIntoView({ block: "end" });
	}, [count]);

	const { party, appointment } = room;

	return (
		<div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-6">
			<Dialog>
				<DialogTrigger
					aria-label="모임 장소 이용 정보 보기"
					className="flex items-center gap-3 rounded-2xl bg-card p-3.5 text-left"
				>
					<div className="size-[52px] shrink-0 rounded-xl bg-[#dcdcdc]" aria-hidden />
					<div className="flex min-w-0 flex-1 flex-col gap-1.5">
						<span className="truncate text-[15px] leading-[21px] font-medium">{party.place}</span>
						<span className="truncate text-xs leading-[17px] text-muted-foreground">
							{formatPartyDay(party.startsAt)} {dayjs(party.startsAt).format("HH:mm")} ·{" "}
							{party.memberCount}명 · {party.title}
						</span>
					</div>
					<ChevronRight
						className="size-[18px] shrink-0 text-muted-foreground"
						strokeWidth={1.8}
						aria-hidden
					/>
				</DialogTrigger>
				<DialogContent className="max-h-[85dvh] overflow-y-auto bg-background p-3">
					<DialogTitle className="sr-only">모임 장소 이용 정보</DialogTitle>
					<PlaceInfo facilityId={party.facilityId} />
				</DialogContent>
			</Dialog>

			<ol className="flex flex-col gap-4">
				{room.messages.map((message, i) => {
					const previous = room.messages[i - 1];
					const newDay = !previous || !dayjs(previous.sentAt).isSame(message.sentAt, "day");
					const showName =
						message.sender === "partner" && (newDay || previous?.sender !== "partner");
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
									senderName={showName ? room.partnerName : undefined}
								/>
							</li>
						</Fragment>
					);
				})}
			</ol>

			{appointment && (
				<section className="mx-5 flex flex-col gap-2 rounded-2xl bg-card px-4 py-[18px]">
					<h2 className="text-sm leading-[22px] font-medium">함께할 약속이 정해졌어요</h2>
					<p className="text-[13px] leading-[18px] text-foreground/80">
						{formatPartyDay(appointment.at)} {dayjs(appointment.at).format("A h:mm")} ·{" "}
						{appointment.spot}
					</p>
					<div className="flex items-center justify-between gap-2">
						<span className="truncate text-xs leading-[17px] text-muted-foreground">
							{party.place}
						</span>
						<Chip tone="filled" onClick={comingSoon} className="text-black">
							약속 보기
						</Chip>
					</div>
				</section>
			)}
			<div ref={bottomRef} />
		</div>
	);
}

/** 모임 장소(공공시설)의 운영 시간·요금·예약 링크. */
function PlaceInfo({ facilityId }: { facilityId: string | null }) {
	const { data, isPending, isError } = useFacilityQuery(facilityId);
	if (!facilityId || isError) {
		return <p className="p-4 text-sm text-muted-foreground">장소 정보를 불러오지 못했어요.</p>;
	}
	if (isPending) return <Skeleton className="h-[260px] rounded-2xl bg-card" />;
	return <FacilityInfo facility={data} />;
}
