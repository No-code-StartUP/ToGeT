import { postCreateInputSchema } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { type ReactNode, useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { type Post, type PostCategory, postCategoryLabels } from "@/entities/post";
import { orpc } from "@/shared/api";
import { Button, Chip, Field, fieldInputClass, Textarea } from "@/shared/ui";

type PostInput = z.infer<typeof postCreateInputSchema>;
const categories = Object.entries(postCategoryLabels) as [PostCategory, string][];

type PostWriteFormProps = {
	header: ReactNode;
	onWritten: (postId: string) => void;
	/** 있으면 이 글을 고칩니다. */
	post?: Post;
};

/** 커뮤니티 글쓰기와 내 글 고치기: 분류, 제목, 내용. */
export function PostWriteForm({ header, onWritten, post }: PostWriteFormProps) {
	const ids = useId();
	const { register, control, handleSubmit, formState } = useForm<PostInput>({
		resolver: zodResolver(postCreateInputSchema),
		defaultValues: post
			? { category: post.category, title: post.title, body: post.body }
			: { title: "", body: "" },
	});
	const create = useMutation(
		orpc.post.create.mutationOptions({
			onSuccess: (created) => {
				toast.success("글을 올렸어요");
				onWritten(created.id);
			},
			onError: () => toast.error("글을 올리지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
	const update = useMutation(
		orpc.post.update.mutationOptions({
			onSuccess: (updated) => {
				toast.success("글을 고쳤어요");
				onWritten(updated.id);
			},
			onError: () => toast.error("글을 고치지 못했어요. 잠시 후 다시 시도해주세요."),
		}),
	);
	const isPending = create.isPending || update.isPending;
	const { errors } = formState;

	return (
		<form
			noValidate
			onSubmit={handleSubmit(
				(input) => (post ? update.mutate({ ...input, id: post.id }) : create.mutate(input)),
				// 폰에서는 키보드에 가려 위쪽 오류 문구가 안 보일 수 있어서 토스트로도 알립니다.
				(invalid) => {
					const first = invalid.category ?? invalid.title ?? invalid.body;
					if (first?.message) toast.error(first.message);
				},
			)}
			className="flex h-full flex-col"
		>
			<div className="relative flex flex-1 flex-col gap-5 overflow-y-auto p-5">
				{header}
				<Field label="어떤 이야기인가요?" error={errors.category?.message}>
					<Controller
						control={control}
						name="category"
						render={({ field }) => (
							<div className="flex flex-wrap gap-[7px]">
								{categories.map(([value, label]) => (
									<Chip
										key={value}
										tone={field.value === value ? "filled" : "ghost"}
										size="md"
										aria-pressed={field.value === value}
										onClick={() => field.onChange(value)}
									>
										{label}
									</Chip>
								))}
							</div>
						)}
					/>
				</Field>
				<Field label="제목" htmlFor={`${ids}-title`} error={errors.title?.message}>
					<input
						id={`${ids}-title`}
						maxLength={60}
						placeholder="예: 배드민턴장 처음 갈 때 챙기면 좋은 것"
						aria-invalid={!!errors.title}
						className={fieldInputClass}
						{...register("title")}
					/>
				</Field>
				<Field label="내용" htmlFor={`${ids}-body`} error={errors.body?.message}>
					<Textarea
						id={`${ids}-body`}
						maxLength={2000}
						placeholder="이웃과 나누고 싶은 시설 이야기나 꿀팁을 적어주세요."
						aria-invalid={!!errors.body}
						className="min-h-[180px] rounded-[10px] border-border bg-card px-[13px] py-[13px] text-sm leading-[22px] md:text-sm"
						{...register("body")}
					/>
				</Field>
			</div>
			<div className="shrink-0 bg-card p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
				<Button type="submit" variant="brand" size="cta" disabled={isPending}>
					{post ? (isPending ? "고치는 중…" : "수정 완료") : isPending ? "올리는 중…" : "글 올리기"}
				</Button>
			</div>
		</form>
	);
}
