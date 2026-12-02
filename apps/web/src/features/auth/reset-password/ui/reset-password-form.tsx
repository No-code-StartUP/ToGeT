import { passwordResetInputSchema } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { authErrorMessage } from "@/entities/session";
import { supabase } from "@/shared/api";
import { Button, ErrorText, Field, fieldInputClass } from "@/shared/ui";

type ResetInput = z.infer<typeof passwordResetInputSchema>;

/** 재설정 메일을 보냅니다. 메일의 링크는 이 앱으로 돌아와 새 비밀번호 화면을 엽니다. */
export function ResetPasswordForm() {
	const ids = useId();
	const { register, handleSubmit, formState, getValues } = useForm<ResetInput>({
		resolver: zodResolver(passwordResetInputSchema),
		defaultValues: { email: "" },
	});
	const { mutate, isPending, isSuccess, error } = useMutation({
		mutationFn: async ({ email }: ResetInput) => {
			const { error } = await supabase.auth.resetPasswordForEmail(email, {
				redirectTo: window.location.origin,
			});
			if (error) throw error;
		},
	});

	if (isSuccess) {
		return (
			<p className="rounded-xl bg-card p-4 text-sm leading-[22px]">
				<b>{getValues("email")}</b>로 재설정 메일을 보냈어요. 메일의 링크를 눌러 새 비밀번호를
				정해주세요.
			</p>
		);
	}

	return (
		<form
			noValidate
			onSubmit={handleSubmit((input) => mutate(input))}
			className="flex flex-col gap-5"
		>
			<Field
				label="가입한 이메일"
				htmlFor={`${ids}-email`}
				hint="비밀번호를 다시 정할 수 있는 링크를 보내드려요."
				error={formState.errors.email?.message}
			>
				<input
					id={`${ids}-email`}
					type="email"
					autoComplete="email"
					inputMode="email"
					aria-invalid={!!formState.errors.email}
					className={fieldInputClass}
					{...register("email")}
				/>
			</Field>
			{error && <ErrorText>{authErrorMessage(error)}</ErrorText>}
			<Button type="submit" variant="brand" size="cta" disabled={isPending}>
				{isPending ? "보내는 중…" : "재설정 메일 받기"}
			</Button>
		</form>
	);
}
