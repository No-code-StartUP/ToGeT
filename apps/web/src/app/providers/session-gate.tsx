import { type ReactNode, useEffect } from "react";
import { startSessionSync, useSessionStore } from "@/entities/session";
import { AuthPage } from "@/pages/auth";

/**
 * 로그인해야 앱(Stackflow)이 보입니다. 저장된 세션을 확인하는 동안은 빈 화면,
 * 로그아웃 상태면 로그인 화면, 재설정 링크로 들어왔으면 새 비밀번호 화면입니다.
 */
export function SessionGate({ children }: { children: ReactNode }) {
	const status = useSessionStore((state) => state.status);
	useEffect(startSessionSync, []);

	if (status === "loading") return <div className="min-h-dvh bg-background" aria-busy />;
	if (status === "recovery") return <AuthPage recovery />;
	if (status === "signed-out") return <AuthPage />;
	return children;
}
