import { useState } from "react";
import {
	PartyCard,
	type PartyCategory,
	partyCategoryLabels,
	usePartiesQuery,
} from "@/entities/party";
import { cn } from "@/shared/lib";
import { Button, Skeleton, sortArrowIcon } from "@/shared/ui";

const categories = Object.entries(partyCategoryLabels) as [PartyCategory, string][];

/** 목적별 필터와 우리 동네 모임팟 목록. */
export function PartyFeed() {
	const [category, setCategory] = useState<PartyCategory>();
	const { data: parties, isPending, isError } = usePartiesQuery(category);

	return (
		<div className="flex flex-col gap-4">
			<fieldset className="flex gap-2 overflow-x-auto" aria-label="목적별 모임">
				<CategoryChip selected={!category} onClick={() => setCategory(undefined)}>
					전체
				</CategoryChip>
				{categories.map(([value, label]) => (
					<CategoryChip
						key={value}
						selected={category === value}
						onClick={() => setCategory(value)}
					>
						{label}
					</CategoryChip>
				))}
			</fieldset>

			<section className="flex flex-col gap-2.5" aria-labelledby="party-feed-title">
				<div className="flex items-center justify-between">
					<h2 id="party-feed-title" className="text-lg leading-[25px] font-bold">
						우리 동네 모임팟
					</h2>
					<span className="flex items-center gap-0.5 text-xs leading-[17px] text-muted-foreground">
						거리순
						<img src={sortArrowIcon} alt="" width={12} height={12} />
					</span>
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
					parties.map((party) => <PartyCard key={party.id} party={party} />)
				)}
			</section>
		</div>
	);
}

function CategoryChip({
	selected,
	className,
	...props
}: { selected: boolean } & React.ComponentProps<typeof Button>) {
	return (
		<Button
			size="sm"
			aria-pressed={selected}
			className={cn(
				"h-auto shrink-0 rounded-lg px-2.5 py-[5px] text-xs leading-[17px] font-medium",
				!selected && "bg-card text-muted-foreground hover:bg-card/70",
				className,
			)}
			{...props}
		/>
	);
}
