import { appointmentSchema } from "@app/contract";
import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";
import { orpc } from "@/shared/api";
import { dayjs } from "@/shared/lib";
import {
	Button,
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	ErrorText,
	Field,
	fieldInputClass,
} from "@/shared/ui";

type AppointmentDialogProps = {
	roomId: string;
	/** 이미 정한 약속이 있으면 그 값으로 채웁니다. */
	current: { at: string; spot: string } | null;
	/** 기본값으로 쓸 모임 시작 시각. */
	partyStartsAt: string;
	className?: string;
};

/** 모임장이 날짜·시간·만날 곳을 정합니다. 정하면 대화방에 안내 메시지가 올라갑니다. */
export function AppointmentDialog({
	roomId,
	current,
	partyStartsAt,
	className,
}: AppointmentDialogProps) {
	const ids = useId();
	const start = dayjs(current?.at ?? partyStartsAt);
	const [open, setOpen] = useState(false);
	const [date, setDate] = useState(start.format("YYYY-MM-DD"));
	const [time, setTime] = useState(start.format("HH:mm"));
	const [spot, setSpot] = useState(current?.spot ?? "");
	const [error, setError] = useState<string>();

	const save = useMutation(
		orpc.chat.setAppointment.mutationOptions({
			onSuccess: () => {
				toast.success("약속을 정했어요");
				setOpen(false);
			},
			onError: () => toast.error("약속을 정하지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);

	const submit = () => {
		const parsed = appointmentSchema.safeParse({
			at: dayjs(`${date}T${time}`).toISOString(),
			spot,
		});
		if (!parsed.success) {
			setError(parsed.error.issues[0]?.message);
			return;
		}
		setError(undefined);
		save.mutate({ roomId, ...parsed.data });
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger className={className}>{current ? "약속 바꾸기" : "약속 정하기"}</DialogTrigger>
			<DialogContent className="flex flex-col gap-4 p-4">
				<DialogHeader>
					<DialogTitle className="text-lg leading-[25px] font-bold">함께할 약속</DialogTitle>
				</DialogHeader>
				<div className="flex gap-3">
					<Field label="날짜" htmlFor={`${ids}-date`} className="min-w-0 flex-1">
						<input
							id={`${ids}-date`}
							type="date"
							value={date}
							min={dayjs().format("YYYY-MM-DD")}
							onChange={(e) => setDate(e.target.value)}
							className={`${fieldInputClass} border border-border`}
						/>
					</Field>
					<Field label="시간" htmlFor={`${ids}-time`} className="w-[120px] shrink-0">
						<input
							id={`${ids}-time`}
							type="time"
							value={time}
							onChange={(e) => setTime(e.target.value)}
							className={`${fieldInputClass} border border-border`}
						/>
					</Field>
				</div>
				<Field label="만날 곳" htmlFor={`${ids}-spot`}>
					<input
						id={`${ids}-spot`}
						value={spot}
						maxLength={40}
						placeholder="예: 체육관 입구"
						onChange={(e) => setSpot(e.target.value)}
						className={`${fieldInputClass} border border-border`}
					/>
				</Field>
				{error && <ErrorText>{error}</ErrorText>}
				<Button type="button" variant="brand" size="cta" disabled={save.isPending} onClick={submit}>
					{save.isPending ? "정하는 중…" : "약속 정하기"}
				</Button>
			</DialogContent>
		</Dialog>
	);
}
