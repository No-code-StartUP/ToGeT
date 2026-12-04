import { useFlow } from "@stackflow/react";
import { useState } from "react";
import {
	PartyCard,
	type PartyCategory,
	type PartySort,
	partyCategoryLabels,
	partySortLabels,
	usePartiesQuery,
} from "@/entities/party";
import { Chip, Skeleton, SortMenu } from "@/shared/ui";

const categories = Object.entries(partyCategoryLabels) as [PartyCategory, string][];

/** 목적별 필터와 우리 동네 모임팟 목록. 모임을 누르면 모임 상세가 열립니다. */
export function PartyFeed() {
	const { push } = useFlow();
	const [category, setCategory] = useState<PartyCategory>();
	const [sort, setSort] = useState<PartySort>("latest");
	const { data: parties, isPending, isError } = usePartiesQuery(category, sort);

	return (
		<div className="flex flex-col gap-4">
			<fieldset className="flex min-w-0 gap-2 overflow-x-auto" aria-label="목적별 모임">
				<Chip selected={!category} onClick={() => setCategory(undefined)}>
					전체
				</Chip>
				{categories.map(([value, label]) => (
					<Chip key={value} selected={category === value} onClick={() => setCategory(value)}>
						{label}
					</Chip>
				))}
			</fieldset>

			<section className="flex flex-col gap-2.5" aria-labelledby="party-feed-title">
				<div className="flex items-center justify-between">
					<h2 id="party-feed-title" className="text-lg leading-[25px] font-bold">
						우리 동네 모임팟
					</h2>
					<SortMenu value={sort} labels={partySortLabels} onChange={setSort} />
				</div>

				{isPending ? (
					Array.from({ length: 3 }, (_, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
						<Skeleton key={i} className="h-[132px] rounded-2xl bg-card" />
					))
				) : isError ? (
					<p className="py-10 text-center text-sm text-muted-foreground">
						모임팟을 불러오지 못했어요.
					</p>
				) : parties.length === 0 ? (
					<p className="py-10 text-center text-sm text-muted-foreground">
						아직 열린 모임팟이 없어요.
					</p>
				) : (
					parties.map((party) => (
						<button
							key={party.id}
							type="button"
							className="rounded-2xl text-left transition-transform active:scale-[0.99]"
							onClick={() => push("PartyDetailPage", { partyId: party.id })}
						>
							<PartyCard party={party} />
						</button>
					))
				)}
			</section>
		</div>
	);
}
