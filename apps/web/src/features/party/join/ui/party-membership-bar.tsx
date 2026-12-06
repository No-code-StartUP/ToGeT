import type { ReactNode } from "react";
import { type PartyDetail, partyStatus } from "@/entities/party";
import { Button } from "@/shared/ui";
import { useJoinParty, useLeaveParty } from "../model/use-membership";
import { JoinRequestDialog } from "./join-request-dialog";

type PartyMembershipBarProps = {
	detail: PartyDetail;
	/** 모임장과의 대화방을 엽니다. */
	onChat: () => void;
	/** 내가 연 모임일 때 보여줄 내용(예: 대화 중인 이웃 목록). */
	hostSlot?: ReactNode;
};

const textButtonClass =
	"self-center text-[13px] leading-[18px] text-muted-foreground disabled:opacity-50";

/**
 * 모임 상세 아래쪽 행동 영역. 내 역할(참여 전/신청 중/참여 중/모임장)과 참여 방식
 * (바로 참여/승인 후 참여)에 따라 버튼이 바뀝니다.
 */
export function PartyMembershipBar({ detail, onChat, hostSlot }: PartyMembershipBarProps) {
	const join = useJoinParty();
	const leave = useLeaveParty();
	const id = detail.party.id;

	if (detail.myRole === "host") {
		return (
			hostSlot ?? (
				<p className="text-center text-sm leading-5 text-muted-foreground">
					내가 연 모임이에요. 이웃이 말을 걸면 여기서 대화할 수 있어요.
				</p>
			)
		);
	}

	if (detail.myRole === "member" || detail.myRole === "pending") {
		// 시작했거나 끝난 모임은 취소할 수 없어서 버튼을 숨깁니다.
		const status = partyStatus(detail.party);
		const canLeave = status !== "ended" && status !== "ongoing";
		return (
			<div className="flex flex-col gap-2">
				{detail.myRole === "pending" && (
					<p className="text-center text-[13px] leading-[18px] text-muted-foreground">
						모임장 확인을 기다리는 중이에요
					</p>
				)}
				<Button type="button" variant="brand" size="cta" onClick={onChat}>
					모임장과 대화하기
				</Button>
				{canLeave && (
					<button
						type="button"
						disabled={leave.isPending}
						onClick={() => leave.mutate({ id })}
						className={textButtonClass}
					>
						{detail.myRole === "pending" ? "신청 취소" : "참여 취소"}
					</button>
				)}
			</div>
		);
	}

	const status = partyStatus(detail.party);
	const started = status === "ended" || status === "ongoing";
	const closed = detail.isFull || started || detail.myRole === "rejected";
	const label =
		detail.myRole === "rejected"
			? "이번 모임은 함께하기 어려워요"
			: status === "ended"
				? "끝난 모임이에요"
				: status === "ongoing"
					? "이미 시작한 모임이에요"
					: detail.isFull
						? "모집 마감"
						: detail.party.joinMode === "approval"
							? "참여 신청하기"
							: join.isPending
								? "참여하는 중…"
								: "참여하기";

	return (
		<div className="flex gap-2">
			<Button
				type="button"
				variant="secondary"
				size="secondary"
				className="h-[51px] w-[110px] shrink-0 rounded-xl border border-border text-sm"
				onClick={onChat}
			>
				문의하기
			</Button>
			{detail.party.joinMode === "approval" && !closed ? (
				<JoinRequestDialog partyId={id}>{label}</JoinRequestDialog>
			) : (
				<Button
					type="button"
					variant="brand"
					size="cta"
					disabled={closed || join.isPending}
					onClick={() => join.mutate({ id })}
				>
					{label}
				</Button>
			)}
		</div>
	);
}
