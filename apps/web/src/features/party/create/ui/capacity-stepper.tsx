import { Minus, Plus } from "lucide-react";
import { cn } from "@/shared/lib";

type CapacityStepperProps = {
	id: string;
	value: number;
	min: number;
	max: number;
	invalid?: boolean;
	onChange: (value: number) => void;
};

/** 모집 인원을 − / + 로 정하는 칸. 범위가 정해져 있어 직접 입력보다 누르는 편이 분명합니다. */
export function CapacityStepper({ id, value, min, max, invalid, onChange }: CapacityStepperProps) {
	const buttonClass =
		"flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary transition-colors active:bg-muted disabled:opacity-35";

	return (
		<fieldset
			id={id}
			aria-label="모집 인원"
			aria-invalid={invalid}
			className={cn(
				"flex h-12 w-full min-w-0 items-center justify-between rounded-[10px] border border-border bg-card px-2",
				invalid && "border-destructive",
			)}
		>
			<button
				type="button"
				aria-label="인원 줄이기"
				disabled={value <= min}
				onClick={() => onChange(Math.max(min, value - 1))}
				className={buttonClass}
			>
				<Minus className="size-4" strokeWidth={2} aria-hidden />
			</button>
			<output aria-live="polite" className="text-sm leading-5 font-medium tabular-nums">
				{value}명
			</output>
			<button
				type="button"
				aria-label="인원 늘리기"
				disabled={value >= max}
				onClick={() => onChange(Math.min(max, value + 1))}
				className={buttonClass}
			>
				<Plus className="size-4" strokeWidth={2} aria-hidden />
			</button>
		</fieldset>
	);
}
