import type { ReactNode } from "react";
import type { PartyDetail } from "@/entities/party";
import { Button } from "@/shared/ui";
import { useJoinParty, useLeaveParty } from "../model/use-membership";

type PartyMembershipBarProps = {
	detail: PartyDetail;
	/** 모임장과의 대화방을 엽니다. */
	onChat: () => void;
	/** 내가 연 모임일 때 보여줄 내용(예: 대화 중인 이웃 목록). */
	hostSlot?: ReactNode;
};

/** 모임 상세 아래쪽 행동 영역. 내 역할(참여 전/참여 중/모임장)에 따라 버튼이 바뀝니다. */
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

	if (detail.myRole === "member") {
		return (
			<div className="flex flex-col gap-2">
				<Button type="button" variant="brand" size="cta" onClick={onChat}>
					모임장과 대화하기
				</Button>
				<button
					type="button"
					disabled={leave.isPending}
					onClick={() => leave.mutate({ id })}
					className="self-center text-[13px] leading-[18px] text-muted-foreground disabled:opacity-50"
				>
					참여 취소
				</button>
			</div>
		);
	}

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
			<Button
				type="button"
				variant="brand"
				size="cta"
				disabled={detail.isFull || join.isPending}
				onClick={() => join.mutate({ id })}
			>
				{detail.isFull ? "모집 마감" : join.isPending ? "참여하는 중…" : "참여하기"}
			</Button>
		</div>
	);
}
