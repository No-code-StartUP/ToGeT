import { reviewCreateInputSchema } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { Textarea } from "@/shared/ui";
import { useCreateReview } from "../model/use-create-review";

type ReviewFormProps = { facilityId: string; facilityName: string };

/** 다녀온 시설에 별점 대신 한 줄 흔적을 남기는 카드. */
export function ReviewForm({ facilityId, facilityName }: ReviewFormProps) {
	const id = useId();
	const { register, handleSubmit, reset, formState } = useForm({
		resolver: zodResolver(reviewCreateInputSchema),
		defaultValues: { facilityId, body: "" },
	});
	const { mutate, isPending } = useCreateReview(() => reset());

	return (
		<form
			noValidate
			onSubmit={handleSubmit((input) => mutate(input))}
			className="flex flex-col gap-3 rounded-2xl bg-card p-4"
		>
			<label htmlFor={id} className="text-base leading-[22px] font-medium">
				{facilityName}
			</label>
			<Textarea
				id={id}
				placeholder="예: 2층 탈의실이 더 한산해요"
				aria-invalid={!!formState.errors.body}
				className="min-h-20 rounded-xl border-border p-3 text-sm leading-5 placeholder:text-[#b8bfcb] md:text-sm"
				{...register("body")}
			/>
			{formState.errors.body && (
				<p className="-mt-1 text-xs text-destructive">{formState.errors.body.message}</p>
			)}
			<button
				type="submit"
				disabled={isPending}
				className="h-12 rounded-lg bg-brand text-base leading-[22px] font-medium text-brand-foreground transition-opacity disabled:opacity-60"
			>
				리뷰 남기기
			</button>
		</form>
	);
}
