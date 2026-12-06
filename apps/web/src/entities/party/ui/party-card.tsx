import { dayjs } from "@/shared/lib";
import { Badge } from "@/shared/ui";
import { formatPartySchedule } from "../model/format";
import { partyStatus, partyStatusLabels } from "../model/status";
import type { Party } from "../model/types";

/** 홈 목록에서 오면 `access`(내 장소에서의 거리)도 함께 보여줍니다. */
export function PartyCard({ party }: { party: Party & { access?: string | null } }) {
	return (
		<article className="flex flex-col gap-[7px] rounded-2xl bg-card p-3.5">
			<div className="flex items-center justify-between gap-2 text-[11px] leading-[15px]">
				<span className="font-bold text-foreground/70">
					{partyStatusLabels[partyStatus(party)]} · {party.memberCount}/{party.capacity}명
				</span>
				<span className="text-muted-foreground">
					{party.hostName} · {dayjs(party.createdAt).fromNow()}
				</span>
			</div>
			<h3 className="text-[17px] leading-6 font-bold [overflow-wrap:anywhere]">{party.title}</h3>
			<p className="text-xs leading-[17px] text-muted-foreground">
				{formatPartySchedule(party)} · {party.place}
				{party.access && <span className="font-medium text-foreground/70"> · {party.access}</span>}
			</p>
			{party.tags.length > 0 && (
				<ul className="flex flex-wrap gap-1.5">
					{party.tags.map((tag) => (
						<li key={tag}>
							<Badge
								variant="secondary"
								className="h-auto rounded-lg px-2.5 py-[5px] text-xs leading-[17px]"
							>
								{tag}
							</Badge>
						</li>
					))}
				</ul>
			)}
		</article>
	);
}
