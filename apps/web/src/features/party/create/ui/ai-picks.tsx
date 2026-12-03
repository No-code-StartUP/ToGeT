import type { Facility } from "@/entities/facility";
import { cn } from "@/shared/lib";
import { PhotoThumb, sparkleIcon } from "@/shared/ui";
import { facilitySummaryLine } from "../model/facility-line";

type AiPicksProps = {
	picks: { facility: Facility; reason: string }[];
	selectedId: string;
	onPick: (facility: Facility) => void;
};

/** AI가 고른 시설과 고른 이유. 누르면 그 시설이 모임 장소로 선택됩니다. */
export function AiPicks({ picks, selectedId, onPick }: AiPicksProps) {
	if (picks.length === 0) {
		return (
			<p className="rounded-xl bg-card p-[13px] text-xs leading-[17px] text-muted-foreground">
				AI가 고를 만한 곳을 찾지 못했어요. 거리순 추천이나 직접 검색을 써보세요.
			</p>
		);
	}
	return (
		<section className="flex flex-col gap-2" aria-label="AI가 고른 시설">
			<h3 className="flex items-center gap-1 text-sm leading-5 font-bold">
				<img src={sparkleIcon} alt="" width={16} height={16} />
				AI가 고른 시설
			</h3>
			<ul className="flex flex-col gap-2">
				{picks.map(({ facility, reason }) => {
					const selected = facility.id === selectedId;
					return (
						<li key={facility.id}>
							<button
								type="button"
								aria-pressed={selected}
								onClick={() => onPick(facility)}
								className={cn(
									"flex w-full items-center gap-3 rounded-xl border bg-card p-[13px] text-left transition-colors",
									selected ? "border-brand" : "border-transparent",
								)}
							>
								{facility.photoUrl && <PhotoThumb src={facility.photoUrl} alt={facility.venue} />}
								<span className="flex min-w-0 flex-1 flex-col gap-1">
									<span className="text-sm leading-5 font-bold">{facility.name}</span>
									<span className="text-[13px] leading-[18px]">{reason}</span>
									<span className="text-xs leading-[17px] text-muted-foreground">
										{facilitySummaryLine(facility)}
									</span>
								</span>
							</button>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
