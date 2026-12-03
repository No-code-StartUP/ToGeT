import { ArrowUp, Loader2, Plus } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { cn } from "@/shared/lib";
import { useSendGroupMessage } from "../model/use-send-group-message";
import { useSendImage } from "../model/use-send-image";
import { useSendMessage } from "../model/use-send-message";

/** 1:1 대화방 맨 아래 입력줄: 사진(+), 메시지 칸, 보내기. */
export function MessageComposer({ roomId }: { roomId: string }) {
	const { mutate } = useSendMessage(roomId);
	return (
		<ComposerBar
			onSend={(body) => mutate({ roomId, body })}
			leading={<ImageButton roomId={roomId} />}
		/>
	);
}

/** 단체방 맨 아래 입력줄: 메시지 칸, 보내기. */
export function GroupMessageComposer({ partyId }: { partyId: string }) {
	const { mutate } = useSendGroupMessage(partyId);
	return <ComposerBar onSend={(body) => mutate({ partyId, body })} />;
}

function ComposerBar({ onSend, leading }: { onSend: (body: string) => void; leading?: ReactNode }) {
	const [body, setBody] = useState("");
	const canSend = body.trim().length > 0;

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				if (!canSend) return;
				onSend(body.trim());
				setBody("");
			}}
			className="flex shrink-0 items-center gap-3 border-t border-border bg-card px-3.5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]"
		>
			{leading}
			<input
				aria-label="메시지"
				placeholder="메시지를 입력해 주세요"
				value={body}
				maxLength={1000}
				onChange={(e) => setBody(e.target.value)}
				className="h-12 min-w-0 flex-1 rounded-xl bg-background px-3.5 text-sm leading-5 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
			/>
			<button
				type="submit"
				aria-label="보내기"
				disabled={!canSend}
				className={cn(
					"flex h-11 w-10 shrink-0 items-center justify-center rounded-[10px] transition-colors",
					canSend ? "bg-brand" : "bg-[#6c6c6c]",
				)}
			>
				<ArrowUp className="size-6 text-white" strokeWidth={1.8} aria-hidden />
			</button>
		</form>
	);
}

function ImageButton({ roomId }: { roomId: string }) {
	const image = useSendImage(roomId);
	const fileInput = useRef<HTMLInputElement>(null);
	return (
		<>
			<button
				type="button"
				aria-label="사진 보내기"
				disabled={image.isPending}
				onClick={() => fileInput.current?.click()}
				className="disabled:opacity-50"
			>
				{image.isPending ? (
					<Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
				) : (
					<Plus className="size-6 text-muted-foreground" strokeWidth={1.8} aria-hidden />
				)}
			</button>
			<input
				ref={fileInput}
				type="file"
				accept="image/jpeg,image/png,image/webp,image/gif"
				className="hidden"
				aria-hidden
				tabIndex={-1}
				onChange={(e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) image.send(file);
				}}
			/>
		</>
	);
}
