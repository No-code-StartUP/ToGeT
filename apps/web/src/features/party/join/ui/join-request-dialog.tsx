import { partyJoinInputSchema } from "@app/contract";
import { useId, useState } from "react";
import {
	Button,
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	ErrorText,
	Field,
	Textarea,
} from "@/shared/ui";
import { useJoinParty } from "../model/use-membership";

type JoinRequestDialogProps = {
	partyId: string;
	disabled?: boolean;
	children: string;
};

/** 승인제 모임의 참여 신청. 모임장에게 남길 한마디는 선택입니다. */
export function JoinRequestDialog({ partyId, disabled, children }: JoinRequestDialogProps) {
	const ids = useId();
	const [open, setOpen] = useState(false);
	const [message, setMessage] = useState("");
	const [error, setError] = useState<string>();
	const join = useJoinParty(() => setOpen(false));

	const submit = () => {
		const parsed = partyJoinInputSchema.safeParse({ id: partyId, message });
		if (!parsed.success) {
			setError(parsed.error.issues[0]?.message);
			return;
		}
		setError(undefined);
		join.mutate(parsed.data);
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger
				disabled={disabled}
				render={<Button type="button" variant="brand" size="cta" />}
			>
				{children}
			</DialogTrigger>
			<DialogContent className="gap-5 bg-card p-5">
				<DialogHeader>
					<DialogTitle className="text-lg leading-[25px] font-bold">참여 신청</DialogTitle>
				</DialogHeader>
				<Field label="모임장에게 한마디 (선택)" htmlFor={`${ids}-message`}>
					<Textarea
						id={`${ids}-message`}
						value={message}
						onChange={(e) => setMessage(e.target.value)}
						placeholder="탁구 3개월 쳤어요. 라켓 있어요!"
						className="min-h-[84px] rounded-[10px] border-border bg-card px-[13px] py-[13px] text-sm leading-5 md:text-sm"
					/>
				</Field>
				{error && <ErrorText>{error}</ErrorText>}
				<Button type="button" variant="brand" size="cta" disabled={join.isPending} onClick={submit}>
					{join.isPending ? "신청하는 중…" : "신청하기"}
				</Button>
			</DialogContent>
		</Dialog>
	);
}
