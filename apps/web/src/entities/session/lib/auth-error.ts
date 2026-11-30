import type { AuthError } from "@supabase/supabase-js";

/** Supabase Auth 오류를 화면에 보일 해요체 문구로 바꿉니다. */
export function authErrorMessage(error: AuthError | Error): string {
	const code = "code" in error ? error.code : undefined;
	switch (code) {
		case "invalid_credentials":
			return "이메일이나 비밀번호가 맞지 않아요";
		case "email_not_confirmed":
			return "메일 인증이 아직 안 됐어요. 받은 메일의 링크를 눌러주세요";
		case "user_already_exists":
		case "email_exists":
			return "이미 가입된 이메일이에요";
		case "weak_password":
			return "더 안전한 비밀번호를 써주세요";
		case "same_password":
			return "지금 비밀번호와 다른 비밀번호를 써주세요";
		case "over_email_send_rate_limit":
		case "over_request_rate_limit":
			return "요청이 너무 많아요. 잠시 후 다시 시도해주세요";
		default:
			return "잠시 후 다시 시도해주세요";
	}
}
