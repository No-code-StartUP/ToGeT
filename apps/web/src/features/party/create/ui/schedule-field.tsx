import { useId, useState } from "react";
import { dayjs } from "@/shared/lib";
import {
	Button,
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Input,
} from "@/shared/ui";
import { formatScheduleRange, toIso } from "../model/schedule";

type ScheduleFieldProps = {
	id: string;
	startsAt: string;
	endsAt: string;
	invalid?: boolean;
	onChange: (value: { startsAt: string; endsAt: string }) => void;
};

/** "오늘 13:00–18:00"처럼 보이는 칸. 누르면 날짜와 시작·끝 시각을 고르는 창이 열립니다. */
export function ScheduleField({ id, startsAt, endsAt, invalid, onChange }: ScheduleFieldProps) {
	const ids = useId();
	const [open, setOpen] = useState(false);
	const [date, setDate] = useState(() => dayjs(startsAt).format("YYYY-MM-DD"));
	const [start, setStart] = useState(() => dayjs(startsAt).format("HH:mm"));
	const [end, setEnd] = useState(() => dayjs(endsAt).format("HH:mm"));

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger
				id={id}
				aria-invalid={invalid}
				className="h-12 w-full truncate rounded-[10px] border border-border bg-card px-[13px] text-left text-sm leading-5 whitespace-nowrap aria-invalid:border-destructive"
			>
				{formatScheduleRange(startsAt, endsAt)}
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>모임 시간</DialogTitle>
				</DialogHeader>
				<div className="flex flex-col gap-3">
					<label htmlFor={`${ids}-date`} className="flex flex-col gap-1.5 text-sm font-medium">
						날짜
						<Input
							id={`${ids}-date`}
							type="date"
							value={date}
							min={dayjs().format("YYYY-MM-DD")}
							onChange={(e) => setDate(e.target.value)}
						/>
					</label>
					<div className="flex gap-3">
						<label
							htmlFor={`${ids}-start`}
							className="flex flex-1 flex-col gap-1.5 text-sm font-medium"
						>
							시작
							<Input
								id={`${ids}-start`}
								type="time"
								value={start}
								onChange={(e) => setStart(e.target.value)}
							/>
						</label>
						<label
							htmlFor={`${ids}-end`}
							className="flex flex-1 flex-col gap-1.5 text-sm font-medium"
						>
							끝
							<Input
								id={`${ids}-end`}
								type="time"
								value={end}
								onChange={(e) => setEnd(e.target.value)}
							/>
						</label>
					</div>
				</div>
				<DialogFooter>
					<Button
						type="button"
						disabled={!date || !start || !end}
						onClick={() => {
							onChange({ startsAt: toIso(date, start), endsAt: toIso(date, end) });
							setOpen(false);
						}}
					>
						확인
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
