import { PhotoThumb } from "@/shared/ui";
import { facilitySummary } from "../model/summary";
import type { Facility } from "../model/types";

type FacilityOptionProps = {
	facility: Facility;
	/** 같은 목록의 라디오 버튼끼리 공유하는 이름. */
	name: string;
	selected: boolean;
	onSelect: () => void;
};

/** 시설 추천 목록의 한 줄(라디오 버튼). 고른 시설은 브랜드 색 테두리가 생깁니다. */
export function FacilityOption({ facility, name, selected, onSelect }: FacilityOptionProps) {
	return (
		<label className="relative flex cursor-pointer items-center gap-3 rounded-xl border border-transparent bg-card p-[13px] transition-colors has-checked:border-brand has-focus-visible:ring-2 has-focus-visible:ring-ring/50">
			<input
				type="radio"
				name={name}
				value={facility.id}
				checked={selected}
				onChange={onSelect}
				className="sr-only"
			/>
			{facility.photoUrl && <PhotoThumb src={facility.photoUrl} alt={facility.venue} />}
			<span className="flex min-w-0 flex-1 flex-col gap-1">
				<span className="flex items-baseline justify-between gap-2">
					<span className="text-sm leading-5 font-bold [overflow-wrap:anywhere]">
						{facility.name}
					</span>
					{facility.rating && (
						<span className="shrink-0 text-xs leading-[17px] text-muted-foreground">
							<span aria-hidden>★</span>
							<span className="sr-only">별점</span> {facility.rating.average.toFixed(1)} · 후기{" "}
							{facility.rating.count}
						</span>
					)}
				</span>
				<span className="text-xs leading-[17px] text-muted-foreground">
					{[facility.area, facility.access, facility.type !== "기타" && facility.type]
						.filter(Boolean)
						.join(" · ")}
				</span>
				<span className="text-xs leading-[17px] text-foreground/70">
					{facilitySummary(facility)}
				</span>
			</span>
		</label>
	);
}
