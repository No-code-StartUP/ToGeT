import { reviewCreateInputSchema } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { cn } from "@/shared/lib";
import { Textarea } from "@/shared/ui";
import { useCreateReview } from "../model/use-create-review";

type ReviewFormProps = { facilityId: string; facilityName: string };

const STARS = [1, 2, 3, 4, 5] as const;

/** 다녀온 시설에 별점(1~5)과 한 줄 흔적을 남기는 카드. */
export function ReviewForm({ facilityId, facilityName }: ReviewFormProps) {
	const id = useId();
	const { register, control, handleSubmit, reset, formState } = useForm({
		resolver: zodResolver(reviewCreateInputSchema),
		defaultValues: { facilityId, rating: 0, body: "" },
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
			<Controller
				control={control}
				name="rating"
				render={({ field, fieldState }) => (
					<fieldset className="flex flex-col gap-1">
						<legend className="sr-only">별점</legend>
						<div className="flex gap-1">
							{STARS.map((score) => (
								<label
									key={score}
									className="cursor-pointer rounded-sm p-0.5 has-focus-visible:ring-2 has-focus-visible:ring-ring"
								>
									<input
										type="radio"
										name={field.name}
										value={score}
										checked={field.value === score}
										onChange={() => field.onChange(score)}
										aria-label={`${score}점`}
										className="sr-only"
									/>
									<Star
										aria-hidden
										strokeWidth={1.6}
										className={cn(
											"size-7 transition-colors",
											score <= field.value
												? "fill-brand text-brand"
												: "fill-transparent text-muted-foreground/40",
										)}
									/>
								</label>
							))}
						</div>
						{fieldState.error && (
							<p className="text-xs text-destructive">{fieldState.error.message}</p>
						)}
					</fieldset>
				)}
			/>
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
