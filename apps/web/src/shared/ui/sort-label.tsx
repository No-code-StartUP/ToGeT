import sortArrowIcon from "./icons/sort-arrow.svg";

/** 목록 제목 오른쪽의 "거리순 ▼". 아직 정렬을 바꿀 수는 없습니다. */
export function SortLabel({ children = "거리순" }: { children?: string }) {
	return (
		<span className="flex shrink-0 items-center gap-0.5 text-xs leading-[17px] text-muted-foreground">
			{children}
			<img src={sortArrowIcon} alt="" width={12} height={12} />
		</span>
	);
}
