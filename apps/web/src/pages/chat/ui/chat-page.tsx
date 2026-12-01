import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";
import { Fragment, type ReactNode, useEffect, useRef } from "react";
import { type ChatRoom, MessageBubble, useChatRealtime, useChatRoomQuery } from "@/entities/chat";
import { FacilityInfo, useFacilityQuery } from "@/entities/facility";
import { formatPartyDay } from "@/entities/party";
import { AppointmentDialog } from "@/features/chat/appointment";
import { MessageComposer } from "@/features/chat/send";
import { dayjs } from "@/shared/lib";
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
	Skeleton,
} from "@/shared/ui";

export const ChatPage: ActivityComponentType<"ChatPage"> = ({ params }) => {
	const { pop, push } = useFlow();
	const { data: room, isPending, isError } = useChatRoomQuery(params.roomId);
	useChatRealtime(params.roomId);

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
					{room && (
						<DropdownMenu>
							<DropdownMenuTrigger aria-label="더 보기">
								<Ellipsis className="size-6 text-muted-foreground" strokeWidth={1.8} aria-hidden />
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuItem
									onClick={() => push("PartyDetailPage", { partyId: room.party.id })}
								>
									모임 상세 보기
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					)}
				</header>

				{isPending ? (
					<div className="flex-1 p-4">
						<Skeleton className="h-[84px] rounded-2xl bg-card" />
					</div>
				) : isError ? (
					<p className="flex-1 py-10 text-center text-sm text-muted-foreground">
						대화방을 열지 못했어요.
					</p>
				) : (
					<>
						<ChatThread room={room} />
						<MessageComposer roomId={room.id} />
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
			<PlaceDialog facilityId={party.facilityId}>
				<div className="size-[52px] shrink-0 rounded-xl bg-muted" aria-hidden />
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
			</PlaceDialog>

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

			{appointment ? (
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
						<div className="flex shrink-0 gap-1.5">
							{room.myRole === "host" && (
								<AppointmentDialog
									roomId={room.id}
									current={appointment}
									partyStartsAt={party.startsAt}
									className={chipClass}
								/>
							)}
							<PlaceDialog facilityId={party.facilityId} plain>
								<span className={chipClass}>약속 장소 보기</span>
							</PlaceDialog>
						</div>
					</div>
				</section>
			) : (
				room.myRole === "host" && (
					<section className="mx-5 flex items-center justify-between gap-2 rounded-2xl bg-card px-4 py-3.5">
						<p className="text-[13px] leading-[18px] text-muted-foreground">
							이야기가 됐으면 약속을 정해보세요.
						</p>
						<AppointmentDialog
							roomId={room.id}
							current={null}
							partyStartsAt={party.startsAt}
							className={chipClass}
						/>
					</section>
				)
			)}
			<div ref={bottomRef} />
		</div>
	);
}

const chipClass =
	"inline-flex items-center rounded-lg bg-secondary px-2.5 py-[5px] text-xs leading-[17px] font-medium text-black";

/** 누르면 모임 장소(공공시설)의 운영 시간·요금·예약 링크가 창으로 뜹니다. */
function PlaceDialog({
	facilityId,
	plain = false,
	children,
}: {
	facilityId: string | null;
	/** true면 카드 모양 없이 children만 버튼으로 씁니다. */
	plain?: boolean;
	children: ReactNode;
}) {
	return (
		<Dialog>
			<DialogTrigger
				aria-label="모임 장소 이용 정보 보기"
				className={plain ? "" : "flex items-center gap-3 rounded-2xl bg-card p-3.5 text-left"}
			>
				{children}
			</DialogTrigger>
			<DialogContent className="max-h-[85dvh] overflow-y-auto bg-background p-3">
				<DialogTitle className="sr-only">모임 장소 이용 정보</DialogTitle>
				<PlaceInfo facilityId={facilityId} />
			</DialogContent>
		</Dialog>
	);
}

function PlaceInfo({ facilityId }: { facilityId: string | null }) {
	const { data, isPending, isError } = useFacilityQuery(facilityId);
	if (!facilityId || isError) {
		return <p className="p-4 text-sm text-muted-foreground">장소 정보를 불러오지 못했어요.</p>;
	}
	if (isPending) return <Skeleton className="h-[260px] rounded-2xl bg-card" />;
	return <FacilityInfo facility={data} />;
}
