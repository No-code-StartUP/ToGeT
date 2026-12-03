import { ChevronRight } from "lucide-react";
import { dayjs } from "@/shared/lib";
import { PhotoThumb } from "@/shared/ui";
import type { Visit } from "../model/types";

/** 다녀온 시설 목록의 한 줄. 시설 사진이 없으면 회색 칸만 둡니다. */
export function VisitRow({ visit }: { visit: Visit }) {
	return (
		<div className="flex items-center gap-3 rounded-xl bg-card p-3">
			<PhotoThumb src={visit.facilityPhotoUrl} alt={visit.facilityName} />
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<span className="truncate text-sm leading-5 font-medium">{visit.facilityName}</span>
				<span className="truncate text-xs leading-[17px] text-muted-foreground">
					{dayjs(visit.visitedOn).format("MM.DD")} · {visit.note}
				</span>
			</div>
			<ChevronRight
				className="size-5 shrink-0 text-muted-foreground/70"
				strokeWidth={1.25}
				aria-hidden
			/>
		</div>
	);
}
