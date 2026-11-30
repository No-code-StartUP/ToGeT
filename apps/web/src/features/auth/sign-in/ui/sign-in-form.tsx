import { signInInputSchema } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { authErrorMessage } from "@/entities/session";
import { supabase } from "@/shared/api";
import { Button, ErrorText, Field, fieldInputClass } from "@/shared/ui";

type SignInInput = z.infer<typeof signInInputSchema>;

/** 이메일·비밀번호 로그인. 성공하면 세션이 바뀌면서 앱이 열립니다. */
export function SignInForm({ onForgotPassword }: { onForgotPassword: () => void }) {
	const ids = useId();
	const { register, handleSubmit, formState } = useForm<SignInInput>({
		resolver: zodResolver(signInInputSchema),
		defaultValues: { email: "", password: "" },
	});
	const { mutate, isPending, error } = useMutation({
		mutationFn: async (input: SignInInput) => {
			const { error } = await supabase.auth.signInWithPassword(input);
			if (error) throw error;
		},
	});
	const { errors } = formState;

	return (
		<form
			noValidate
			onSubmit={handleSubmit((input) => mutate(input))}
			className="flex flex-col gap-5"
		>
			<Field label="이메일" htmlFor={`${ids}-email`} error={errors.email?.message}>
				<input
					id={`${ids}-email`}
					type="email"
					autoComplete="email"
					inputMode="email"
					placeholder="toget@example.com"
					aria-invalid={!!errors.email}
					className={fieldInputClass}
					{...register("email")}
				/>
			</Field>
			<Field label="비밀번호" htmlFor={`${ids}-password`} error={errors.password?.message}>
				<input
					id={`${ids}-password`}
					type="password"
					autoComplete="current-password"
					aria-invalid={!!errors.password}
					className={fieldInputClass}
					{...register("password")}
				/>
			</Field>
			{error && <ErrorText>{authErrorMessage(error)}</ErrorText>}
			<Button type="submit" variant="brand" size="cta" disabled={isPending}>
				{isPending ? "로그인하는 중…" : "로그인"}
			</Button>
			<button
				type="button"
				onClick={onForgotPassword}
				className="self-center text-[13px] leading-[18px] text-muted-foreground"
			>
				비밀번호를 잊었어요
			</button>
		</form>
	);
}
