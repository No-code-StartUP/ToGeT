import { signUpInputSchema } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { authErrorMessage } from "@/entities/session";
import { supabase } from "@/shared/api";
import { Button, ErrorText, Field, fieldInputClass } from "@/shared/ui";

type SignUpInput = z.infer<typeof signUpInputSchema>;

/**
 * 이메일 회원가입. 닉네임은 가입 정보(user metadata)로 넘기고, DB 트리거가
 * 그 값으로 프로필을 만듭니다. 메일 인증이 켜져 있으면 세션 대신 안내가 보입니다.
 */
export function SignUpForm() {
	const ids = useId();
	const { register, handleSubmit, formState, getValues } = useForm<SignUpInput>({
		resolver: zodResolver(signUpInputSchema),
		defaultValues: { email: "", password: "", nickname: "" },
	});
	const { mutate, isPending, error, data } = useMutation({
		mutationFn: async ({ email, password, nickname }: SignUpInput) => {
			const { data, error } = await supabase.auth.signUp({
				email,
				password,
				options: { data: { nickname }, emailRedirectTo: window.location.origin },
			});
			if (error) throw error;
			// 메일 인증이 켜져 있으면 이미 가입된 이메일도 성공처럼 오지만 identities가 비어 있습니다.
			if (data.user && data.user.identities?.length === 0) {
				throw Object.assign(new Error("exists"), { code: "user_already_exists" });
			}
			return { needsConfirmation: !data.session };
		},
	});
	const { errors } = formState;

	if (data?.needsConfirmation) {
		return (
			<p className="rounded-xl bg-card p-4 text-sm leading-[22px]">
				<b>{getValues("email")}</b>로 인증 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요.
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
				label="닉네임"
				htmlFor={`${ids}-nickname`}
				hint="모임과 글에 이 이름으로 보여요."
				error={errors.nickname?.message}
			>
				<input
					id={`${ids}-nickname`}
					autoComplete="nickname"
					maxLength={12}
					placeholder="예: 주말랠리"
					aria-invalid={!!errors.nickname}
					className={fieldInputClass}
					{...register("nickname")}
				/>
			</Field>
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
			<Field
				label="비밀번호"
				htmlFor={`${ids}-password`}
				hint="8자 이상으로 정해주세요."
				error={errors.password?.message}
			>
				<input
					id={`${ids}-password`}
					type="password"
					autoComplete="new-password"
					aria-invalid={!!errors.password}
					className={fieldInputClass}
					{...register("password")}
				/>
			</Field>
			{error && <ErrorText>{authErrorMessage(error)}</ErrorText>}
			<Button type="submit" variant="brand" size="cta" disabled={isPending}>
				{isPending ? "가입하는 중…" : "가입하기"}
			</Button>
		</form>
	);
}
