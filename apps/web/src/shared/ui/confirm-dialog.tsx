import { Button } from "./button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog";

type ConfirmDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: string;
	confirmLabel: string;
	pending?: boolean;
	onConfirm: () => void;
};

/** 지우기처럼 되돌릴 수 없는 일을 하기 전에 한 번 더 묻는 창. */
export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	confirmLabel,
	pending,
	onConfirm,
}: ConfirmDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex flex-col gap-4 p-5" showCloseButton={false}>
				<div className="flex flex-col gap-1">
					<DialogTitle className="text-lg leading-[25px] font-bold">{title}</DialogTitle>
					{description && (
						<DialogDescription className="text-[13px] leading-[18px] text-muted-foreground">
							{description}
						</DialogDescription>
					)}
				</div>
				<div className="flex gap-2">
					<Button
						type="button"
						variant="secondary"
						size="secondary"
						className="flex-1 bg-secondary"
						onClick={() => onOpenChange(false)}
					>
						취소
					</Button>
					<Button
						type="button"
						size="secondary"
						className="flex-1 bg-destructive font-bold text-white hover:bg-destructive/90"
						disabled={pending}
						onClick={onConfirm}
					>
						{confirmLabel}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
