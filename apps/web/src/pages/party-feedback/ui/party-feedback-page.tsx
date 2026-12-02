import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronLeft } from "lucide-react";
import { usePendingFeedbackQuery } from "@/entities/record";
import { FeedbackForm } from "@/features/record/feedback";
import { Skeleton } from "@/shared/ui";

/** 끝난 모임 하나에서 함께한 이웃 평가. 기록 탭의 "평가하기"에서 열립니다. */
export const PartyFeedbackPage: ActivityComponentType<"PartyFeedbackPage"> = ({ params }) => {
	const { pop } = useFlow();
	const { data, isPending, isError } = usePendingFeedbackQuery();
	const target = data?.find((t) => t.party.id === params.partyId);

	return (
		<AppScreen backgroundColor="var(--background)">
			<div className="flex h-full flex-col">
				<header className="flex h-20 shrink-0 items-center gap-3 bg-card px-4">
					<button type="button" aria-label="뒤로" onClick={() => pop()}>
						<ChevronLeft className="size-6 text-primary" strokeWidth={1.8} aria-hidden />
					</button>
					<h1 className="truncate text-lg leading-[25px] font-bold text-primary">
						함께한 이웃 평가
					</h1>
				</header>
				{isPending ? (
					<div className="p-5">
						<Skeleton className="h-[160px] rounded-2xl bg-card" />
					</div>
				) : isError || !target ? (
					<p className="flex-1 py-10 text-center text-sm text-muted-foreground">
						평가할 모임이 없어요.
					</p>
				) : (
					<FeedbackForm target={target} onDone={() => pop()} />
				)}
			</div>
		</AppScreen>
	);
};
