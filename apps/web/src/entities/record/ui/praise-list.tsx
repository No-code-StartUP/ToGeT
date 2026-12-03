import { praiseLabels } from "../model/praise";
import type { RecordOverview } from "../model/types";

/** 받은 칭찬 도장과 횟수(많은 순서). */
export function PraiseList({ praises }: { praises: RecordOverview["praises"] }) {
	return (
		<ul className="flex flex-col gap-2 rounded-2xl bg-card p-4 text-sm leading-5">
			{praises.map(({ praise, count }) => (
				<li key={praise} className="flex justify-between">
					<span>{praiseLabels[praise]}</span>
					<b className="font-bold">{count}</b>
				</li>
			))}
		</ul>
	);
}
