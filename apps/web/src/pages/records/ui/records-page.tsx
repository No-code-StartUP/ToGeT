import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import {
	formatPartySchedule,
	type MyParty,
	partyStatus,
	partyStatusLabels,
	useMyPartiesQuery,
} from "@/entities/party";
import {
	attendanceCount,
	attendanceRate,
	PraiseList,
	type RecordOverview,
	StampBoard,
	usePendingFeedbackQuery,
	useRecordOverviewQuery,
	VisitRow,
} from "@/entities/record";
import { useMeQuery } from "@/entities/session";
import { SignOutButton } from "@/features/auth/sign-out";
import { ReviewForm } from "@/features/record/review";
import { Skeleton } from "@/shared/ui";
import { TabLayout } from "@/widgets/tab-layout";

export const RecordsPage: ActivityComponentType<"RecordsPage"> = () => {
	const { data, isPending, isError } = useRecordOverviewQuery();
	const me = useMeQuery();

	return (
		<TabLayout current="RecordsPage">
			<div className="-mx-1 flex flex-col gap-5">
				<header className="flex items-center justify-between">
					<div className="flex items-baseline gap-2">
						<h1 className="text-xl leading-[29px] font-bold text-primary">기록</h1>
						{me.data && (
							<span className="text-[13px] leading-[18px] text-muted-foreground">
								{me.data.nickname}님
							</span>
						)}
					</div>
					<SignOutButton />
				</header>
				{isPending ? (
					<>
						<Skeleton className="h-[77px] rounded-2xl bg-card" />
						<Skeleton className="h-[207px] rounded-2xl bg-card" />
					</>
				) : isError ? (
					<p className="py-10 text-center text-sm text-muted-foreground">
						기록을 불러오지 못했어요.
					</p>
				) : (
					<RecordContent overview={data} />
				)}
			</div>
		</TabLayout>
	);
};

function RecordContent({ overview }: { overview: RecordOverview }) {
	const count = attendanceCount(overview.attendance);
	const rate = attendanceRate(overview.attendance);
	const stats = [
		// 3번 넘게 함께했으면 출석률, 그 전에는 횟수만.
		{ value: rate ?? count ?? "-", label: rate && count ? `출석 ${count}` : "출석" },
		{ value: `${overview.neighborCount}명`, label: "함께한 이웃" },
		{ value: `${overview.stamps.length}곳`, label: "도장 찍은 시설" },
	];

	return (
		<>
			<dl className="grid grid-cols-3 rounded-2xl bg-card p-4">
				{stats.map(({ value, label }) => (
					<div key={label} className="flex flex-col-reverse gap-1">
						<dt className="text-[11px] leading-[15px] font-medium text-muted-foreground">
							{label}
						</dt>
						<dd className="text-lg leading-[25px] font-bold text-black">{value}</dd>
					</div>
				))}
			</dl>

			<FeedbackPrompt />

			<MyParties />

			{overview.reviewTarget && (
				<ReviewForm
					key={overview.reviewTarget.visitId}
					visitId={overview.reviewTarget.visitId}
					facilityName={overview.reviewTarget.facilityName}
				/>
			)}

			{overview.stamps.length > 0 && (
				<section className="flex flex-col gap-3" aria-labelledby="stamps-title">
					<h2 id="stamps-title" className="text-lg leading-[25px] font-bold">
						내 동네 도장판
					</h2>
					<StampBoard stamps={overview.stamps} />
				</section>
			)}

			{overview.praises.length > 0 && (
				<section className="flex flex-col gap-3" aria-labelledby="praises-title">
					<h2 id="praises-title" className="text-lg leading-[25px] font-bold">
						이웃에게 받은 칭찬 도장
					</h2>
					<PraiseList praises={overview.praises} />
				</section>
			)}

			<section className="flex flex-col gap-3" aria-labelledby="visits-title">
				<h2 id="visits-title" className="text-lg leading-[25px] font-bold">
					다녀온 시설
				</h2>
				{overview.visits.length === 0 ? (
					<p className="rounded-xl bg-card p-4 text-sm text-muted-foreground">
						모임에 다녀오면 여기에 쌓여요.
					</p>
				) : (
					overview.visits.map((visit) => <VisitRow key={visit.id} visit={visit} />)
				)}
			</section>
		</>
	);
}

const roleLabels: Record<MyParty["myRole"], string> = {
	host: "내가 연 모임",
	member: "참여 확정",
	pending: "확정 기다리는 중",
};

/** 내가 열었거나 참여·신청한 모임. 다가오는 모임은 다 보이고, 지난 모임은 3개부터 접습니다. */
function MyParties() {
	const { data } = useMyPartiesQuery();
	const [showAllPast, setShowAllPast] = useState(false);
	if (!data) return null;
	const upcoming = data.filter((p) => partyStatus(p) !== "ended");
	const past = data.filter((p) => partyStatus(p) === "ended");
	const shownPast = showAllPast ? past : past.slice(0, 3);
	return (
		<section className="flex flex-col gap-3" aria-labelledby="my-parties-title">
			<h2 id="my-parties-title" className="text-lg leading-[25px] font-bold">
				내 모임
			</h2>
			{upcoming.length === 0 ? (
				<p className="rounded-xl bg-card p-4 text-sm text-muted-foreground">
					다가오는 모임이 없어요. 홈에서 우리 동네 모임을 찾아보세요.
				</p>
			) : (
				<ul className="flex flex-col gap-2">
					{upcoming.map((party) => (
						<MyPartyRow key={party.id} party={party} />
					))}
				</ul>
			)}
			{past.length > 0 && (
				<>
					<h3 className="pt-1 text-sm leading-5 font-bold text-muted-foreground">지난 모임</h3>
					<ul className="flex flex-col gap-2">
						{shownPast.map((party) => (
							<MyPartyRow key={party.id} party={party} />
						))}
					</ul>
					{past.length > shownPast.length && (
						<button
							type="button"
							onClick={() => setShowAllPast(true)}
							className="self-center text-[13px] leading-[18px] text-muted-foreground"
						>
							지난 모임 {past.length - shownPast.length}개 더 보기
						</button>
					)}
				</>
			)}
		</section>
	);
}

function MyPartyRow({ party }: { party: MyParty }) {
	const { push } = useFlow();
	const ended = partyStatus(party) === "ended";
	return (
		<li>
			<button
				type="button"
				onClick={() => push("PartyDetailPage", { partyId: party.id })}
				className="flex w-full items-center gap-3 rounded-2xl bg-card px-4 py-3.5 text-left"
			>
				<span className="flex min-w-0 flex-1 flex-col gap-1">
					<span className="text-[11px] leading-[15px] font-bold text-foreground/70">
						{ended ? partyStatusLabels.ended : roleLabels[party.myRole]}
						{!ended && party.myRole === "host" && ` · ${party.memberCount}/${party.capacity}명`}
					</span>
					<span className="truncate text-[15px] leading-[21px] font-bold">{party.title}</span>
					<span className="truncate text-xs leading-[17px] text-muted-foreground">
						{formatPartySchedule(party)} · {party.place}
					</span>
				</span>
				<ChevronRight
					className="size-[18px] shrink-0 text-muted-foreground"
					strokeWidth={1.8}
					aria-hidden
				/>
			</button>
		</li>
	);
}

/** 끝난 모임이 있으면 함께한 이웃 평가로 안내합니다. */
function FeedbackPrompt() {
	const { push } = useFlow();
	const { data } = usePendingFeedbackQuery();
	const [first] = data ?? [];
	if (!first) return null;
	return (
		<section className="flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3.5">
			<p className="min-w-0 text-[13px] leading-[18px]">
				<b className="font-bold">{first.party.title}</b> 모임은 어땠나요?
			</p>
			<button
				type="button"
				onClick={() => push("PartyFeedbackPage", { partyId: first.party.id })}
				className="shrink-0 rounded-lg bg-primary px-2.5 py-[5px] text-xs leading-[17px] font-medium text-primary-foreground"
			>
				평가하기
			</button>
		</section>
	);
}
