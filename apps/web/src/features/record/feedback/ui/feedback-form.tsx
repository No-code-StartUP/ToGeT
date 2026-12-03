import { type Concern, concernSchema, type Praise, praiseSchema } from "@app/contract";
import { useState } from "react";
import { type FeedbackTarget, praiseLabels } from "@/entities/record";
import { Button, Chip } from "@/shared/ui";
import { useSubmitFeedback } from "../model/use-submit-feedback";

const concernLabels = {
	late: "늦게 왔어요",
	rude: "불친절했어요",
	unresponsive: "연락이 안 돼요",
} as const satisfies Record<Concern, string>;

type Entry = { noShow: boolean; praises: Praise[]; concerns: Concern[] };

const toggle = <T,>(list: T[], value: T) =>
	list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

/** 끝난 모임에서 함께한 사람마다 칭찬 도장을 고르고, 안 온 사람을 표시합니다. */
export function FeedbackForm({ target, onDone }: { target: FeedbackTarget; onDone: () => void }) {
	const [entries, setEntries] = useState<Record<string, Entry>>(() =>
		Object.fromEntries(
			target.people.map((p) => [p.id, { noShow: false, praises: [], concerns: [] }]),
		),
	);
	const submit = useSubmitFeedback(onDone);
	const update = (id: string, change: (entry: Entry) => Entry) =>
		setEntries((all) => {
			const entry = all[id];
			return entry ? { ...all, [id]: change(entry) } : all;
		});

	return (
		<div className="flex h-full flex-col">
			<div className="relative flex flex-1 flex-col gap-4 overflow-y-auto p-5">
				<p className="text-[13px] leading-[18px] text-muted-foreground">
					<b className="font-bold text-foreground">{target.party.place}</b> 모임은 어땠나요? 칭찬은
					익명으로 전해져요.
				</p>
				{target.people.map((person) => {
					const entry = entries[person.id];
					if (!entry) return null;
					return (
						<article key={person.id} className="flex flex-col gap-3 rounded-2xl bg-card p-4">
							<div className="flex items-center gap-3">
								<span
									className="flex size-9 items-center justify-center rounded-full bg-secondary text-sm font-bold"
									aria-hidden
								>
									{person.nickname.slice(0, 1)}
								</span>
								<span className="flex-1 text-sm leading-5 font-bold">
									{person.nickname}
									{person.isHost && (
										<span className="ml-1.5 text-xs font-bold text-brand">모임장</span>
									)}
								</span>
								<label className="flex items-center gap-1.5 text-xs leading-[17px] text-muted-foreground">
									<input
										type="checkbox"
										checked={entry.noShow}
										onChange={() => update(person.id, (e) => ({ ...e, noShow: !e.noShow }))}
										className="accent-primary"
									/>
									안 왔어요
								</label>
							</div>
							<fieldset
								className="flex flex-wrap gap-1.5 disabled:opacity-30"
								disabled={entry.noShow}
								aria-label={`${person.nickname} 님 칭찬`}
							>
								{praiseSchema.options.map((praise) => (
									<Chip
										key={praise}
										selected={entry.praises.includes(praise)}
										onClick={() =>
											update(person.id, (e) => ({ ...e, praises: toggle(e.praises, praise) }))
										}
									>
										{praiseLabels[praise]}
									</Chip>
								))}
							</fieldset>
							<details className="text-xs leading-[17px] text-muted-foreground">
								<summary className="cursor-pointer">아쉬운 점이 있었나요?</summary>
								<div className="mt-2 flex flex-wrap gap-1.5">
									{concernSchema.options.map((concern) => (
										<Chip
											key={concern}
											selected={entry.concerns.includes(concern)}
											onClick={() =>
												update(person.id, (e) => ({ ...e, concerns: toggle(e.concerns, concern) }))
											}
										>
											{concernLabels[concern]}
										</Chip>
									))}
								</div>
								<p className="mt-2">상대에게 보이지 않아요.</p>
							</details>
						</article>
					);
				})}
			</div>
			<div className="shrink-0 bg-card p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
				<Button
					type="button"
					variant="brand"
					size="cta"
					disabled={submit.isPending}
					onClick={() =>
						submit.mutate({
							partyId: target.party.id,
							entries: Object.entries(entries).map(([userId, entry]) => ({ userId, ...entry })),
						})
					}
				>
					{submit.isPending ? "보내는 중…" : "도장 보내기"}
				</Button>
			</div>
		</div>
	);
}
