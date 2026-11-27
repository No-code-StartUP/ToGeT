import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/shared/lib";

const chipVariants = cva(
	"inline-flex shrink-0 items-center justify-center rounded-lg px-2.5 text-xs leading-[17px] font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50",
	{
		variants: {
			tone: {
				/** 고를 수 있는 칩. 선택되면 진하게, 아니면 흰 바탕에 흐린 글자. */
				choice:
					"bg-card text-muted-foreground hover:bg-card/70 aria-pressed:bg-primary aria-pressed:text-primary-foreground",
				/** 고른 값(태그, 목적)처럼 회색 바탕에 진한 글자. */
				filled: "bg-secondary text-secondary-foreground",
				/** 흰 바탕에 흐린 글자. "+ 태그 추가"처럼 추가 동작에 씁니다. */
				ghost: "bg-card text-muted-foreground hover:bg-card/70",
			},
			size: {
				sm: "py-[5px]",
				md: "py-[7px]",
			},
		},
		defaultVariants: { tone: "choice", size: "sm" },
	},
);

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> &
	VariantProps<typeof chipVariants> & {
		/** `tone="choice"`일 때 선택 상태. `aria-pressed`로 나갑니다. */
		selected?: boolean;
	};

/** 필터, 목적 선택, 태그에 쓰는 작은 둥근 버튼. */
export function Chip({ className, tone, size, selected, type = "button", ...props }: ChipProps) {
	return (
		<button
			type={type}
			aria-pressed={selected}
			className={cn(chipVariants({ tone, size }), className)}
			{...props}
		/>
	);
}
