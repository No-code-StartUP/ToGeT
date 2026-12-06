import type { PublicRecord } from "@app/contract";
import { Users } from "lucide-react";
import { useLocalStorage } from "usehooks-ts";
import type { ChatRoom } from "@/entities/chat";
import { formatPartySchedule } from "@/entities/party";
import { attendanceCount, attendanceRate, praiseLabels } from "@/entities/record";
import { Button, Dialog, DialogContent, DialogTitle } from "@/shared/ui";
import { useApproveRequest, useLeaveParty, useRejectRequest } from "../model/use-membership";

/**
 * 대화방 아래의 참여 상태 카드. 모임장은 신청을 확정·거절하고, 신청한 사람은 기다리거나
 * 취소합니다. 확정되면 둘 다 만날 곳과 단체방 버튼을 한 줄로 봅니다. 신청한 사람은 확정을
 * 처음 볼 때 일정·장소·만날 곳을 담은 확인 창을 한 번 봅니다.
 */
export function JoinRequestCard({
	room,
	onGroupChat,
}: {
	room: ChatRoom;
	/** 단체방으로 이동. */
	onGroupChat: () => void;
}) {
	const approve = useApproveRequest();
	const reject = useRejectRequest();
	const leave = useLeaveParty();
	const request = { id: room.party.id, userId: room.guestId };

	if (room.guestStatus === "pending" && room.myRole === "host") {
		const busy = approve.isPending || reject.isPending;
		return (
			<section className="mx-1 flex flex-col gap-3 rounded-2xl bg-card px-4 py-4">
				<h2 className="text-sm leading-[22px] font-bold">
					{room.partnerName} 님이 참여를 신청했어요
				</h2>
				{room.guestRecord && <GuestRecord record={room.guestRecord} />}
				<div className="flex gap-2">
					<Button
						type="button"
						variant="secondary"
						size="secondary"
						className="flex-1 bg-secondary"
						disabled={busy}
						onClick={() => reject.mutate(request)}
					>
						거절
					</Button>
					<Button
						type="button"
						size="secondary"
						className="flex-[2] font-bold"
						disabled={busy || room.party.memberCount >= room.party.capacity}
						onClick={() => approve.mutate(request)}
					>
						{room.party.memberCount >= room.party.capacity ? "자리가 다 찼어요" : "참여 확정"}
					</Button>
				</div>
			</section>
		);
	}

	if (room.guestStatus === "pending") {
		return (
			<section className="mx-1 flex items-center justify-between gap-2 rounded-2xl bg-card px-4 py-3.5">
				<p className="text-[13px] leading-[18px] text-muted-foreground">
					모임장 확인을 기다리는 중이에요
				</p>
				<Button
					type="button"
					variant="secondary"
					size="sm"
					className="shrink-0 rounded-lg bg-secondary text-xs"
					disabled={leave.isPending}
					onClick={() => leave.mutate({ id: room.party.id })}
				>
					신청 취소
				</Button>
			</section>
		);
	}

	if (room.guestStatus === "member") {
		return (
			<>
				<section className="mx-1 flex items-center gap-3 rounded-2xl bg-card px-4 py-3">
					<p className="min-w-0 flex-1 text-[13px] leading-[18px] text-foreground/80">
						<b className="font-bold text-foreground">참여 확정</b>
						{room.meetingPoint && <> · 만날 곳 {room.meetingPoint}</>}
					</p>
					<Button
						type="button"
						variant="secondary"
						size="sm"
						className="shrink-0 gap-1 rounded-lg bg-secondary text-xs"
						onClick={onGroupChat}
					>
						<Users className="size-3.5" aria-hidden />
						단체방
					</Button>
				</section>
				{room.myRole === "guest" && <ConfirmedDialog room={room} onGroupChat={onGroupChat} />}
			</>
		);
	}

	return null;
}

/** 참여가 확정된 것을 처음 볼 때 한 번 뜨는 창. 이 기기에서 본 모임은 다시 띄우지 않습니다. */
function ConfirmedDialog({ room, onGroupChat }: { room: ChatRoom; onGroupChat: () => void }) {
	const [seen, setSeen] = useLocalStorage(`toget:confirmed-seen:${room.party.id}`, false);
	const { party } = room;
	return (
		<Dialog open={!seen} onOpenChange={(open) => !open && setSeen(true)}>
			<DialogContent className="flex flex-col gap-4 p-5">
				<div className="flex flex-col gap-1">
					<DialogTitle className="text-lg leading-[25px] font-bold">참여가 확정됐어요</DialogTitle>
					<p className="text-[13px] leading-[18px] text-muted-foreground">
						{room.partnerName} 님이 {party.title} 참여를 확정했어요.
					</p>
				</div>
				<dl className="grid grid-cols-[56px_1fr] gap-x-3 gap-y-2 rounded-xl bg-background p-4 text-sm leading-5">
					<dt className="text-muted-foreground">일정</dt>
					<dd>{formatPartySchedule(party)}</dd>
					<dt className="text-muted-foreground">장소</dt>
					<dd className="[overflow-wrap:anywhere]">{party.place}</dd>
					{room.meetingPoint && (
						<>
							<dt className="text-muted-foreground">만날 곳</dt>
							<dd className="font-bold [overflow-wrap:anywhere]">{room.meetingPoint}</dd>
						</>
					)}
				</dl>
				<div className="flex gap-2">
					<Button
						type="button"
						variant="secondary"
						size="secondary"
						className="flex-1 bg-secondary"
						onClick={() => setSeen(true)}
					>
						닫기
					</Button>
					<Button
						type="button"
						size="secondary"
						className="flex-[2] font-bold"
						onClick={() => {
							setSeen(true);
							onGroupChat();
						}}
					>
						단체방으로 이동
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}

/** 모임장이 신청을 판단할 때 보는 신청자의 출석과 받은 칭찬. */
function GuestRecord({ record }: { record: PublicRecord }) {
	const count = attendanceCount(record.attendance);
	if (!count) {
		return (
			<p className="rounded-xl bg-background p-3 text-[13px] leading-[18px] text-muted-foreground">
				새 이웃 · 아직 출석 기록이 없어요
			</p>
		);
	}
	const rate = attendanceRate(record.attendance);
	return (
		<>
			<dl className="grid grid-cols-2 gap-2">
				<div className="rounded-xl bg-background p-3">
					<dt className="text-[11px] leading-[15px] text-muted-foreground">출석</dt>
					<dd className="text-lg leading-[25px] font-bold">
						{count}
						{rate && <span className="ml-1 text-xs font-medium text-muted-foreground">{rate}</span>}
					</dd>
				</div>
				<div className="rounded-xl bg-background p-3">
					<dt className="text-[11px] leading-[15px] text-muted-foreground">도장 찍은 시설</dt>
					<dd className="text-lg leading-[25px] font-bold">{record.facilityCount}곳</dd>
				</div>
			</dl>
			{record.praises.length > 0 && (
				<div className="flex flex-col gap-1.5">
					<span className="text-[11px] leading-[15px] font-medium text-muted-foreground">
						받은 칭찬 도장
					</span>
					<ul className="flex flex-wrap gap-1.5">
						{record.praises.slice(0, 3).map(({ praise, count: n }) => (
							<li
								key={praise}
								className="rounded-lg bg-secondary px-2.5 py-[5px] text-xs leading-[17px]"
							>
								{praiseLabels[praise]} <b className="font-bold">{n}</b>
							</li>
						))}
					</ul>
				</div>
			)}
		</>
	);
}
