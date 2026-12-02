import type { PublicRecord } from "@app/contract";
import type { ChatRoom } from "@/entities/chat";
import { attendanceCount, attendanceRate, praiseLabels } from "@/entities/record";
import { Button } from "@/shared/ui";
import { useApproveRequest, useLeaveParty, useRejectRequest } from "../model/use-membership";

/**
 * 대화방 아래의 참여 상태 카드. 모임장은 신청을 확정·거절하고, 신청한 사람은 기다리거나
 * 취소합니다. 확정되면 둘 다 만날 곳을 봅니다.
 */
export function JoinRequestCard({ room }: { room: ChatRoom }) {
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
			<section className="mx-1 flex flex-col gap-1.5 rounded-2xl bg-card px-4 py-[18px]">
				<h2 className="text-sm leading-[22px] font-bold">참여가 확정됐어요</h2>
				{room.meetingPoint && (
					<p className="text-[13px] leading-[18px] text-foreground/80">
						만날 곳 · <b className="font-bold text-foreground">{room.meetingPoint}</b>
					</p>
				)}
			</section>
		);
	}

	return null;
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
