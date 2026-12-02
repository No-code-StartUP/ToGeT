import { z } from "zod";

/**
 * 로그인·회원가입 폼 검증. 인증 요청은 웹이 Supabase Auth로 직접 보내지만,
 * 사용자에게 보이는 문구는 다른 폼과 같이 계약에 둡니다.
 */
const email = z
	.string()
	.trim()
	.min(1, "이메일을 입력해주세요")
	.pipe(z.email("이메일 형식이 맞지 않아요"));

const password = z
	.string()
	.min(8, "비밀번호는 8자 이상이어야 해요")
	.max(72, "비밀번호는 72자까지 쓸 수 있어요");

export const nicknameSchema = z
	.string()
	.trim()
	.min(2, "닉네임은 2자 이상이어야 해요")
	.max(12, "닉네임은 12자까지 쓸 수 있어요");

export const signInInputSchema = z.object({
	email,
	password: z.string().min(1, "비밀번호를 입력해주세요"),
});

export const signUpInputSchema = z.object({ email, password, nickname: nicknameSchema });

export const passwordResetInputSchema = z.object({ email });

export const newPasswordInputSchema = z.object({ password });
