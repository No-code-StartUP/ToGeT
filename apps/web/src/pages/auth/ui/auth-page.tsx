import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { NewPasswordForm } from "@/features/auth/new-password";
import { ResetPasswordForm } from "@/features/auth/reset-password";
import { SignInForm } from "@/features/auth/sign-in";
import { SignUpForm } from "@/features/auth/sign-up";
import { cn } from "@/shared/lib";
import { togetLogo } from "@/shared/ui";

type Mode = "sign-in" | "sign-up" | "reset";

/**
 * 로그인 전에만 보이는 화면(Stackflow 액티비티가 아님). `app`의 세션 관문이
 * 로그아웃 상태에서는 이 화면을, 재설정 링크로 들어왔으면 `recovery`로 그립니다.
 */
export function AuthPage({ recovery = false }: { recovery?: boolean }) {
	const [mode, setMode] = useState<Mode>("sign-in");

	return (
		<main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 bg-background px-5 pt-14 pb-10">
			<header className="flex flex-col gap-3">
				<img src={togetLogo} alt="ToGeT" width={73} height={24} />
				<h1 className="text-xl leading-[29px] font-bold whitespace-pre-line text-primary">
					{recovery
						? "새 비밀번호를 정해주세요"
						: mode === "reset"
							? "비밀번호를 다시 정할게요"
							: "동네 공공시설에서\n같이 할 이웃을 만나요"}
				</h1>
			</header>

			{recovery ? (
				<NewPasswordForm />
			) : mode === "reset" ? (
				<div className="flex flex-col gap-5">
					<ResetPasswordForm />
					<button
						type="button"
						onClick={() => setMode("sign-in")}
						className="flex items-center gap-0.5 self-center text-[13px] leading-[18px] text-muted-foreground"
					>
						<ChevronLeft className="size-4" strokeWidth={1.8} aria-hidden />
						로그인으로 돌아가기
					</button>
				</div>
			) : (
				<div className="flex flex-col gap-6">
					<div role="tablist" aria-label="로그인 또는 회원가입" className="flex gap-2">
						{(
							[
								["sign-in", "로그인"],
								["sign-up", "회원가입"],
							] as const
						).map(([value, label]) => (
							<button
								key={value}
								type="button"
								role="tab"
								aria-selected={mode === value}
								onClick={() => setMode(value)}
								className={cn(
									"h-[41px] flex-1 rounded-lg text-sm leading-5 font-bold transition-colors",
									mode === value
										? "bg-primary text-primary-foreground"
										: "bg-card text-muted-foreground hover:bg-card/70",
								)}
							>
								{label}
							</button>
						))}
					</div>
					{mode === "sign-in" ? (
						<SignInForm onForgotPassword={() => setMode("reset")} />
					) : (
						<SignUpForm />
					)}
				</div>
			)}
		</main>
	);
}
