import { newPasswordInputSchema } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { authErrorMessage, finishRecovery } from "@/entities/session";
import { supabase } from "@/shared/api";
import { Button, ErrorText, Field, fieldInputClass } from "@/shared/ui";

type NewPasswordInput = z.infer<typeof newPasswordInputSchema>;

/** 재설정 메일의 링크로 들어왔을 때 새 비밀번호를 정합니다. 끝나면 바로 앱으로 들어갑니다. */
export function NewPasswordForm() {
	const ids = useId();
	const { register, handleSubmit, formState } = useForm<NewPasswordInput>({
		resolver: zodResolver(newPasswordInputSchema),
		defaultValues: { password: "" },
	});
	const { mutate, isPending, error } = useMutation({
		mutationFn: async ({ password }: NewPasswordInput) => {
			const { error } = await supabase.auth.updateUser({ password });
			if (error) throw error;
		},
		onSuccess: () => {
			toast.success("비밀번호를 바꿨어요");
			finishRecovery();
		},
	});

	return (
		<form
			noValidate
			onSubmit={handleSubmit((input) => mutate(input))}
			className="flex flex-col gap-5"
		>
			<Field
				label="새 비밀번호"
				htmlFor={`${ids}-password`}
				hint="8자 이상으로 정해주세요."
				error={formState.errors.password?.message}
			>
				<input
					id={`${ids}-password`}
					type="password"
					autoComplete="new-password"
					aria-invalid={!!formState.errors.password}
					className={fieldInputClass}
					{...register("password")}
				/>
			</Field>
			{error && <ErrorText>{authErrorMessage(error)}</ErrorText>}
			<Button type="submit" variant="brand" size="cta" disabled={isPending}>
				{isPending ? "바꾸는 중…" : "비밀번호 바꾸기"}
			</Button>
		</form>
	);
}
