import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "./dropdown-menu";
import sortArrowIcon from "./icons/sort-arrow.svg";

type SortMenuProps<T extends string> = {
	value: T;
	/** 고를 수 있는 정렬과 이름. 순서대로 보입니다. */
	labels: Record<T, string>;
	onChange: (value: T) => void;
};

/** 목록 제목 오른쪽의 "최신순 ▼". 누르면 정렬을 고르는 메뉴가 열립니다. */
export function SortMenu<T extends string>({ value, labels, onChange }: SortMenuProps<T>) {
	const options = Object.entries(labels) as [T, string][];
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label={`정렬: ${labels[value]}`}
				className="flex shrink-0 items-center gap-0.5 text-xs leading-[17px] text-muted-foreground"
			>
				{labels[value]}
				<img src={sortArrowIcon} alt="" width={12} height={12} />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
					{options.map(([option, label]) => (
						<DropdownMenuRadioItem key={option} value={option}>
							{label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
