import type { ReactNode } from "react";
import { cn } from "@/shared/lib";

/** 흰 바탕 입력칸. `<input>`·`<textarea>`에 붙입니다(DESIGN.md 7장 입력). */
export const fieldInputClass =
	"w-full rounded-[10px] bg-card px-[13px] py-[13px] text-sm leading-5 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:ring-2 aria-invalid:ring-destructive/40";

type FieldProps = {
	label: string;
	/** 입력 요소의 id. 주면 칸 이름이 `<label>`이 됩니다. */
	htmlFor?: string;
	hint?: string;
	error?: string;
	className?: string;
	children: ReactNode;
};

/** 칸 이름(14 bold) → 입력 → 오류 또는 힌트(12)를 쌓는 칸 묶음. */
export function Field({ label, htmlFor, hint, error, className, children }: FieldProps) {
	const Label = htmlFor ? "label" : "span";
	return (
		<div className={cn("flex flex-col gap-2", className)}>
			<Label htmlFor={htmlFor} className="text-sm leading-5 font-bold">
				{label}
			</Label>
			{children}
			{error ? (
				<ErrorText>{error}</ErrorText>
			) : (
				hint && <p className="text-xs leading-[17px] text-muted-foreground">{hint}</p>
			)}
		</div>
	);
}

export function ErrorText({ children }: { children: ReactNode }) {
	return (
		<p role="alert" className="text-xs leading-[17px] text-destructive">
			{children}
		</p>
	);
}
