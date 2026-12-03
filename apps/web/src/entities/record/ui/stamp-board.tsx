import type { RecordOverview } from "../model/types";

/** 도장마다 살짝 다른 기울기(손으로 찍은 느낌). */
const tilts = ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6", "-rotate-3", "rotate-2"];

/** 내 동네 도장판: 출석한 시설마다 원형 도장과 횟수. 마지막 칸은 다음 도장 자리. */
export function StampBoard({ stamps }: { stamps: RecordOverview["stamps"] }) {
	return (
		<ul className="grid grid-cols-3 gap-3 rounded-2xl bg-card p-4">
			{stamps.map((stamp, i) => (
				<li key={stamp.facilityId} className="flex justify-center">
					<div
						className={`relative flex size-[84px] flex-col items-center justify-center gap-0.5 rounded-full border-2 border-brand px-2 text-brand ${tilts[i % tilts.length]}`}
					>
						<span
							className="absolute inset-1 rounded-full border-[1.5px] border-dashed border-current opacity-55"
							aria-hidden
						/>
						<span className="line-clamp-2 text-center text-[11px] leading-[13px] font-bold break-keep">
							{stamp.facilityName}
						</span>
						<span className="text-sm leading-5 font-bold">×{stamp.count}</span>
					</div>
				</li>
			))}
			<li className="flex justify-center" aria-hidden>
				<div className="flex size-[84px] items-center justify-center rounded-full border-2 border-dashed border-border text-2xl text-border">
					+
				</div>
			</li>
		</ul>
	);
}
