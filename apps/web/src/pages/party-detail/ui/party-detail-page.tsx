import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import type { ReactNode } from "react";
import { ChatRoomRow, useChatRoomsQuery } from "@/entities/chat";
import { FacilityInfo } from "@/entities/facility";
import {
	formatPartyDay,
	formatPartySchedule,
	type PartyDetail,
	partyCategoryLabels,
	partyStatus,
	partyStatusLabels,
	usePartyQuery,
} from "@/entities/party";
import { attendanceCount } from "@/entities/record";
import { useOpenChat } from "@/features/chat/open";
import { PartyMembershipBar } from "@/features/party/join";
import { PartyPhotoButton } from "@/features/party/photo";
import { Badge, PhotoThumb, Skeleton } from "@/shared/ui";

export const PartyDetailPage: ActivityComponentType<"PartyDetailPage"> = ({ params }) => {
	const { pop, push } = useFlow();
	const { data, isPending, isError } = usePartyQuery(params.partyId);
	const openChat = useOpenChat((roomId) => push("ChatPage", { roomId }));

	return (
		<AppScreen backgroundColor="var(--background)">
			<div className="flex h-full flex-col">
				<header className="flex h-20 shrink-0 items-center gap-3 bg-card px-4">
					<button type="button" aria-label="뒤로" onClick={() => pop()}>
						<ChevronLeft className="size-6 text-primary" strokeWidth={1.8} aria-hidden />
					</button>
					<h1 className="truncate text-lg leading-[25px] font-bold text-primary">모임 상세</h1>
				</header>

				{isPending ? (
					<div className="flex flex-col gap-4 p-5">
						<Skeleton className="h-[180px] rounded-2xl bg-card" />
						<Skeleton className="h-[120px] rounded-2xl bg-card" />
					</div>
				) : isError ? (
					<p className="flex-1 py-10 text-center text-sm text-muted-foreground">
						모임을 불러오지 못했어요.
					</p>
				) : (
					<>
						<PartyBody detail={data} />
						<div className="shrink-0 bg-card p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
							<PartyMembershipBar
								detail={data}
								onChat={() => openChat.mutate({ partyId: data.party.id })}
								hostSlot={<HostChats partyId={data.party.id} />}
							/>
						</div>
					</>
				)}
			</div>
		</AppScreen>
	);
};

function PartyBody({ detail }: { detail: PartyDetail }) {
	const { push } = useFlow();
	const { party, members, facility, meetingPoint, meetingPointLocked } = detail;
	// 단체방은 모임장과 확정된 참여자가 둘 이상일 때부터 엽니다.
	const inGroup = (detail.myRole === "host" || detail.myRole === "member") && members.length > 1;
	return (
		<div className="relative flex flex-1 flex-col gap-5 overflow-y-auto p-5">
			<article className="flex flex-col gap-3 rounded-2xl bg-card p-4">
				<div className="flex items-center justify-between gap-2 text-[11px] leading-[15px]">
					<span className="font-bold text-foreground/70">
						{partyStatusLabels[partyStatus(party)]} · {party.memberCount}/{party.capacity}명
					</span>
					<span className="text-muted-foreground">{partyCategoryLabels[party.category]}</span>
				</div>
				<h2 className="text-xl leading-[29px] font-bold [overflow-wrap:anywhere]">{party.title}</h2>
				<p className="text-[13px] leading-[18px] text-muted-foreground">
					{formatPartySchedule(party)} · {party.place}
					{facility && (
						<span className="font-medium text-foreground/70"> · 내 장소에서 {facility.access}</span>
					)}
				</p>
				{party.description && (
					<p className="text-sm leading-[22px] whitespace-pre-wrap break-keep [overflow-wrap:anywhere]">
						{party.description}
					</p>
				)}
				{party.tags.length > 0 && (
					<ul className="flex flex-wrap gap-1.5">
						{party.tags.map((tag) => (
							<li key={tag}>
								<Badge
									variant="secondary"
									className="h-auto rounded-lg px-2.5 py-[5px] text-xs leading-[17px]"
								>
									{tag}
								</Badge>
							</li>
						))}
					</ul>
				)}
			</article>

			{(meetingPoint || meetingPointLocked) && (
				<Section title="만날 곳">
					<p
						className={
							meetingPoint
								? "rounded-2xl bg-card p-4 text-sm leading-5 font-medium"
								: "rounded-2xl bg-card p-4 text-sm leading-5 text-muted-foreground"
						}
					>
						{meetingPoint ??
							(facility
								? `${facility.venue} 안에서 만나요 (내 장소에서 ${facility.access}). 정확한 위치는 참여가 확정되면 보여요.`
								: "참여가 확정되면 보여요")}
					</p>
				</Section>
			)}

			<Section title={`함께하는 이웃 ${members.length}명`}>
				<ul className="flex flex-col gap-2 rounded-2xl bg-card p-4">
					{members.map((member) => (
						<li key={member.id} className="flex items-center gap-3">
							<span
								className="flex size-9 items-center justify-center rounded-full bg-secondary text-sm font-bold"
								aria-hidden
							>
								{member.nickname.slice(0, 1)}
							</span>
							<span className="flex-1 text-sm leading-5">
								{member.nickname}
								{attendanceCount(member.attendance) && (
									<span className="text-xs leading-[17px] text-muted-foreground">
										{" "}
										· 출석 {attendanceCount(member.attendance)}
									</span>
								)}
							</span>
							{member.isHost && (
								<span className="text-xs leading-[17px] font-bold text-brand">모임장</span>
							)}
						</li>
					))}
				</ul>
				{inGroup && (
					<button
						type="button"
						onClick={() => push("GroupChatPage", { partyId: party.id })}
						className="flex items-center gap-3 rounded-2xl bg-card p-4 text-left"
					>
						<Users className="size-5 shrink-0 text-brand" strokeWidth={1.8} aria-hidden />
						<span className="flex-1 text-sm leading-5 font-bold">단체방에서 이야기하기</span>
						<ChevronRight
							className="size-[18px] shrink-0 text-muted-foreground"
							strokeWidth={1.8}
							aria-hidden
						/>
					</button>
				)}
			</Section>

			{(detail.photos.length > 0 || detail.canAddPhoto) && (
				<Section title="인증샷">
					<ul className="grid grid-cols-3 gap-2">
						{detail.photos.map((photo, i) => (
							<li key={photo.id}>
								<a href={photo.url} target="_blank" rel="noreferrer">
									<PhotoThumb
										src={photo.url}
										alt={`${party.title} 인증샷 ${i + 1}`}
										className="aspect-square size-full rounded-xl"
									/>
								</a>
							</li>
						))}
						{detail.canAddPhoto && (
							<li>
								<PartyPhotoButton partyId={party.id} />
							</li>
						)}
					</ul>
				</Section>
			)}

			<HostHistory history={detail.hostHistory} hostName={party.hostName} />

			{facility && (
				<Section title="모임 장소">
					<FacilityInfo facility={facility} />
				</Section>
			)}
		</div>
	);
}

/** 모임장이 전에 연 모임. 처음 여는 모임장이면 그렇다고 알려줍니다. */
function HostHistory({
	history,
	hostName,
}: {
	history: PartyDetail["hostHistory"];
	hostName: string;
}) {
	const { push } = useFlow();
	if (history.count === 0) {
		return (
			<Section title="모임장의 지난 모임">
				<p className="rounded-2xl bg-card p-4 text-sm leading-5 text-muted-foreground">
					{hostName} 님이 처음 여는 모임이에요.
				</p>
			</Section>
		);
	}
	return (
		<Section title={`모임장이 연 지난 모임 ${history.count}회`}>
			<ul className="flex flex-col rounded-2xl bg-card px-4 py-1">
				{history.recent.map((past) => (
					<li key={past.id} className="border-b border-border last:border-b-0">
						<button
							type="button"
							onClick={() => push("PartyDetailPage", { partyId: past.id })}
							className="flex w-full items-center gap-3 py-3 text-left"
						>
							{past.photoUrl ? (
								<span className="relative shrink-0">
									<PhotoThumb
										src={past.photoUrl}
										alt={`${past.title} 인증샷`}
										className="size-11"
									/>
									<span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-primary px-1 text-[10px] leading-[14px] font-bold whitespace-nowrap text-primary-foreground">
										{past.round}회차
									</span>
								</span>
							) : (
								<span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-xs leading-[17px] font-bold">
									{past.round}회차
								</span>
							)}
							<span className="flex min-w-0 flex-1 flex-col gap-0.5">
								<span className="truncate text-sm leading-5 font-medium">{past.title}</span>
								<span className="truncate text-xs leading-[17px] text-muted-foreground">
									{formatPartyDay(past.startsAt)} · {past.memberCount}명 함께 · {past.place}
								</span>
							</span>
							<ChevronRight
								className="size-4 shrink-0 text-muted-foreground"
								strokeWidth={1.8}
								aria-hidden
							/>
						</button>
					</li>
				))}
			</ul>
		</Section>
	);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="flex flex-col gap-3">
			<h3 className="text-lg leading-[25px] font-bold">{title}</h3>
			{children}
		</section>
	);
}

/** 내 모임에 말을 건 이웃들과의 대화. */
function HostChats({ partyId }: { partyId: string }) {
	const { push } = useFlow();
	const { data } = useChatRoomsQuery(partyId);
	if (!data || data.length === 0) {
		return (
			<p className="text-center text-sm leading-5 text-muted-foreground">
				내가 연 모임이에요. 이웃이 말을 걸면 여기에 대화가 보여요.
			</p>
		);
	}
	return (
		<div className="flex max-h-[40dvh] flex-col gap-2 overflow-y-auto">
			<h3 className="text-sm leading-5 font-bold">대화 중인 이웃 {data.length}명</h3>
			{data.map((room) => (
				<button
					key={room.id}
					type="button"
					className="w-full text-left"
					onClick={() => push("ChatPage", { roomId: room.id })}
				>
					<ChatRoomRow room={room} />
				</button>
			))}
		</div>
	);
}
