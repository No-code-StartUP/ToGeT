import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { toast } from "sonner";
import { useDebounceValue } from "usehooks-ts";
import { orpc } from "@/shared/api";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	fieldInputClass,
	Skeleton,
} from "@/shared/ui";

type District = { sido: string; sigungu: string; label: string };

type PlaceChangeDialogProps = {
	/** 창을 여는 버튼 안의 내용. */
	children: ReactNode;
	className?: string;
	"aria-label"?: string;
};

/**
 * 내 장소 바꾸기. 시·군·구를 고르고 동을 고르면(또는 전체) 그 지역 시설들의 가운데가
 * 내 장소가 됩니다. 이후 거리순 추천과 홈 모임 목록이 새 장소를 기준으로 바뀝니다.
 */
export function PlaceChangeDialog({ children, className, ...rest }: PlaceChangeDialogProps) {
	const [open, setOpen] = useState(false);
	const [district, setDistrict] = useState<District | null>(null);

	const change = useMutation(
		orpc.profile.updatePlace.mutationOptions({
			onSuccess: (profile) => {
				toast.success(`내 장소를 ${profile.place.name}(으)로 바꿨어요`);
				setOpen(false);
			},
			onError: () => toast.error("내 장소를 바꾸지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) setDistrict(null);
			}}
		>
			<DialogTrigger className={className} aria-label={rest["aria-label"]}>
				{children}
			</DialogTrigger>
			<DialogContent className="flex max-h-[80dvh] flex-col gap-3 p-4">
				<DialogHeader>
					<DialogTitle className="text-lg leading-[25px] font-bold">
						{district ? district.label : "내 장소 바꾸기"}
					</DialogTitle>
				</DialogHeader>
				{district ? (
					<DongStep
						district={district}
						pending={change.isPending}
						onBack={() => setDistrict(null)}
						onPick={(dong) =>
							change.mutate({ sido: district.sido, sigungu: district.sigungu, dong })
						}
					/>
				) : (
					<DistrictStep
						onPick={setDistrict}
						pending={change.isPending}
						onPickDong={(d) => change.mutate({ sido: d.sido, sigungu: d.sigungu, dong: d.dong })}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
}

function DistrictStep({
	onPick,
	onPickDong,
	pending,
}: {
	onPick: (district: District) => void;
	/** 동 이름으로 찾은 동네를 바로 고름. */
	onPickDong: (dong: District & { dong: string }) => void;
	pending: boolean;
}) {
	const id = useId();
	const [query, setQuery] = useState("");
	const { data, isPending, isError } = useQuery(
		orpc.region.sigungus.queryOptions({ staleTime: Number.POSITIVE_INFINITY }),
	);
	const q = query.trim();
	const [debounced] = useDebounceValue(q, 250);
	// "영통"처럼 동 이름으로 찾는 사람도 있어서, 시·군·구와 함께 동네도 찾습니다.
	const dongs = useQuery({
		...orpc.region.searchDongs.queryOptions({ input: { query: debounced } }),
		enabled: debounced.length > 0,
	});
	const list = (data ?? []).filter(
		(d) => !q || d.label.includes(q) || d.sido.includes(q) || d.sigungu.includes(q),
	);
	const dongList = q ? (dongs.data ?? []) : [];

	return (
		<>
			<label htmlFor={id} className="relative">
				<span className="sr-only">시·군·구 검색</span>
				<Search
					className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					aria-hidden
				/>
				<input
					id={id}
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder="시·군·구나 동 이름 (예: 고양, 영통동)"
					className={`${fieldInputClass} border border-border pl-9`}
				/>
			</label>
			<div className="-mx-1 min-h-0 flex-1 overflow-y-auto">
				{isPending ? (
					<Skeleton className="h-[200px] rounded-xl bg-card" />
				) : isError ? (
					<p className="py-6 text-center text-sm text-muted-foreground">
						지역을 불러오지 못했어요.
					</p>
				) : list.length === 0 && dongList.length === 0 ? (
					<p className="py-6 text-center text-sm text-muted-foreground">
						{q && dongs.isFetching ? "동네를 찾는 중이에요…" : "맞는 지역이 없어요."}
					</p>
				) : (
					<ul className="flex flex-col">
						{list.map((d) => (
							<li key={`${d.sido}-${d.sigungu}`}>
								<button
									type="button"
									onClick={() => onPick(d)}
									className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left hover:bg-secondary"
								>
									<span className="flex-1 text-sm leading-5">
										<span className="text-muted-foreground">{d.sido} </span>
										{d.sigungu}
									</span>
									<span className="text-xs text-muted-foreground">시설 {d.facilityCount}</span>
									<ChevronRight className="size-4 text-muted-foreground" aria-hidden />
								</button>
							</li>
						))}
						{dongList.map((d) => (
							<li key={`${d.sido}-${d.sigungu}-${d.dong}`}>
								<button
									type="button"
									disabled={pending}
									onClick={() => onPickDong(d)}
									className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left hover:bg-secondary disabled:opacity-50"
								>
									<span className="flex-1 text-sm leading-5">
										<span className="text-muted-foreground">{d.label} </span>
										{d.dong}
									</span>
									<span className="text-xs text-muted-foreground">시설 {d.facilityCount}</span>
								</button>
							</li>
						))}
					</ul>
				)}
			</div>
		</>
	);
}

function DongStep({
	district,
	pending,
	onBack,
	onPick,
}: {
	district: District;
	pending: boolean;
	onBack: () => void;
	onPick: (dong?: string) => void;
}) {
	const { data, isPending } = useQuery(
		orpc.region.dongs.queryOptions({
			input: { sido: district.sido, sigungu: district.sigungu },
			staleTime: Number.POSITIVE_INFINITY,
		}),
	);

	return (
		<>
			<button
				type="button"
				onClick={onBack}
				className="flex w-fit items-center gap-0.5 text-[13px] leading-[18px] text-muted-foreground"
			>
				<ChevronLeft className="size-4" aria-hidden />
				다른 지역 고르기
			</button>
			<div className="-mx-1 min-h-0 flex-1 overflow-y-auto">
				<ul className="flex flex-col">
					<li>
						<button
							type="button"
							disabled={pending}
							onClick={() => onPick()}
							className="w-full rounded-lg px-2 py-2.5 text-left text-sm leading-5 font-bold hover:bg-secondary disabled:opacity-50"
						>
							{district.label} 전체
						</button>
					</li>
					{isPending ? (
						<Skeleton className="mt-2 h-[120px] rounded-xl bg-card" />
					) : (
						data?.map((d) => (
							<li key={d.dong}>
								<button
									type="button"
									disabled={pending}
									onClick={() => onPick(d.dong)}
									className="flex w-full items-center rounded-lg px-2 py-2.5 text-left hover:bg-secondary disabled:opacity-50"
								>
									<span className="flex-1 text-sm leading-5">{d.dong}</span>
									<span className="text-xs text-muted-foreground">시설 {d.facilityCount}</span>
								</button>
							</li>
						))
					)}
				</ul>
			</div>
		</>
	);
}
