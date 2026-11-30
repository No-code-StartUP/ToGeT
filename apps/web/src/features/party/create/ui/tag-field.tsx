import { useState } from "react";
import { Chip } from "@/shared/ui";

type TagFieldProps = {
	value: string[];
	onChange: (tags: string[]) => void;
	max?: number;
};

/** 태그 칩 목록. 칩을 누르면 빠지고, "+ 태그 추가"로 새 태그를 적습니다. */
export function TagField({ value, onChange, max = 5 }: TagFieldProps) {
	const [draft, setDraft] = useState<string | null>(null);

	const commit = () => {
		const tag = draft?.trim();
		if (tag && !value.includes(tag)) onChange([...value, tag]);
		setDraft(null);
	};

	return (
		<div className="flex flex-wrap gap-[7px]">
			{value.map((tag) => (
				<Chip
					key={tag}
					tone="filled"
					size="md"
					aria-label={`${tag} 태그 빼기`}
					onClick={() => onChange(value.filter((t) => t !== tag))}
				>
					{tag}
				</Chip>
			))}
			{draft === null ? (
				value.length < max && (
					<Chip tone="ghost" size="md" onClick={() => setDraft("")}>
						+ 태그 추가
					</Chip>
				)
			) : (
				<input
					// biome-ignore lint/a11y/noAutofocus: 사용자가 방금 "+ 태그 추가"를 눌렀습니다
					autoFocus
					aria-label="새 태그"
					value={draft}
					maxLength={10}
					onChange={(e) => setDraft(e.target.value)}
					onBlur={commit}
					onKeyDown={(e) => {
						if (e.key === "Enter" && !e.nativeEvent.isComposing) {
							e.preventDefault();
							commit();
						}
						if (e.key === "Escape") setDraft(null);
					}}
					className="h-[31px] w-24 rounded-lg bg-card px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
				/>
			)}
		</div>
	);
}
