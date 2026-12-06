import { imageFileSchema } from "@app/contract";
import { useMutation } from "@tanstack/react-query";
import { Camera, Loader2 } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import { orpc } from "@/shared/api";

/**
 * 모임 인증샷 올리기. 올리기 전에 계약의 규칙(10MB 이하, JPG·PNG·WEBP·GIF)으로 먼저
 * 확인해서, 맞지 않으면 올리지 않고 바로 알려줍니다.
 */
export function PartyPhotoButton({ partyId }: { partyId: string }) {
	const fileInput = useRef<HTMLInputElement>(null);
	const add = useMutation(
		orpc.party.addPhoto.mutationOptions({
			onSuccess: () => toast.success("인증샷을 올렸어요"),
			onError: () => toast.error("인증샷을 올리지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
	const upload = (file: File) => {
		const checked = imageFileSchema.safeParse(file);
		if (!checked.success) {
			toast.error(checked.error.issues[0]?.message ?? "올릴 수 없는 파일이에요");
			return;
		}
		add.mutate({ id: partyId, file });
	};

	return (
		<>
			<button
				type="button"
				disabled={add.isPending}
				onClick={() => fileInput.current?.click()}
				className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-card text-xs leading-[17px] text-muted-foreground disabled:opacity-50"
			>
				{add.isPending ? (
					<Loader2 className="size-5 animate-spin" aria-hidden />
				) : (
					<Camera className="size-5" strokeWidth={1.8} aria-hidden />
				)}
				인증샷 올리기
			</button>
			<input
				ref={fileInput}
				type="file"
				accept="image/jpeg,image/png,image/webp,image/gif"
				className="hidden"
				onChange={(e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) upload(file);
				}}
			/>
		</>
	);
}
