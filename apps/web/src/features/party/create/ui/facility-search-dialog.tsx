import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { useDebounceValue } from "usehooks-ts";
import type { Facility } from "@/entities/facility";
import { orpc } from "@/shared/api";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	fieldInputClass,
	PhotoThumb,
	Skeleton,
} from "@/shared/ui";
import { facilitySummaryLine } from "../model/facility-line";

type FacilitySearchDialogProps = {
	/** 창을 여는 버튼 안의 내용. */
	children: ReactNode;
	className?: string;
	/** 이 인원 이상 쓸 수 있는 곳만(수용 인원을 모르는 곳은 남음). */
	minCapacity?: number;
	onPick: (facility: Facility) => void;
};

/** 전국 공공시설을 이름·건물·유형·주소로 찾습니다. 결과는 내 장소에서 가까운 순서입니다. */
export function FacilitySearchDialog({
	children,
	className,
	minCapacity,
	onPick,
}: FacilitySearchDialogProps) {
	const id = useId();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [debounced] = useDebounceValue(query.trim(), 250);
	const results = useQuery({
		...orpc.facility.list.queryOptions({ input: { query: debounced, limit: 20, minCapacity } }),
		enabled: debounced.length > 0,
	});

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger className={className}>{children}</DialogTrigger>
			<DialogContent className="flex max-h-[80dvh] flex-col gap-3 p-4">
				<DialogHeader>
					<DialogTitle className="text-lg leading-[25px] font-bold">시설 직접 검색하기</DialogTitle>
				</DialogHeader>
				<label htmlFor={id} className="relative">
					<span className="sr-only">시설 이름, 건물, 유형, 주소</span>
					<Search
						className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden
					/>
					<input
						id={id}
						value={query}
						maxLength={30}
						onChange={(e) => setQuery(e.target.value)}
						placeholder="예: 배드민턴, 행신도서관, 세미나실"
						className={`${fieldInputClass} border border-border pl-9`}
					/>
				</label>
				<div className="-mx-1 min-h-0 flex-1 overflow-y-auto">
					{!debounced ? (
						<p className="px-1 py-6 text-center text-sm text-muted-foreground">
							찾을 시설 이름이나 유형을 적어주세요.
						</p>
					) : results.isPending ? (
						<Skeleton className="h-[180px] rounded-xl bg-card" />
					) : results.isError ? (
						<p className="py-6 text-center text-sm text-muted-foreground">
							시설을 찾지 못했어요. 잠시 후 다시 시도해주세요.
						</p>
					) : results.data.length === 0 ? (
						<p className="py-6 text-center text-sm text-muted-foreground">
							'{debounced}'에 맞는 시설이 없어요.
						</p>
					) : (
						<ul className="flex flex-col gap-1">
							{results.data.map((facility) => (
								<li key={facility.id}>
									<button
										type="button"
										onClick={() => {
											onPick(facility);
											setOpen(false);
										}}
										className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-secondary"
									>
										{facility.photoUrl && (
											<PhotoThumb
												src={facility.photoUrl}
												alt={facility.venue}
												className="size-11"
											/>
										)}
										<span className="flex min-w-0 flex-1 flex-col gap-0.5">
											<span className="text-sm leading-5 font-bold">{facility.name}</span>
											<span className="text-xs leading-[17px] text-muted-foreground">
												{facilitySummaryLine(facility)}
											</span>
										</span>
									</button>
								</li>
							))}
						</ul>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
