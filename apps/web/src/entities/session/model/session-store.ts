import { create } from "zustand";
import { queryClient, supabase } from "@/shared/api";

/**
 * - `loading`: 저장된 세션을 확인하는 중
 * - `signed-out` / `signed-in`: 로그인 여부
 * - `recovery`: 비밀번호 재설정 메일의 링크로 들어옴. 새 비밀번호를 정할 때까지 앱 대신 그 화면을 보여줍니다.
 */
export type SessionStatus = "loading" | "signed-out" | "signed-in" | "recovery";

type SessionState = { status: SessionStatus; userId: string | null };

const cameFromRecoveryLink = () => window.location.hash.includes("type=recovery");

export const useSessionStore = create<SessionState>(() => ({
	status: cameFromRecoveryLink() ? "recovery" : "loading",
	userId: null,
}));

let started = false;

/** 앱 시작 시 한 번 부릅니다. 이후 로그인·로그아웃·토큰 갱신을 따라갑니다. */
export function startSessionSync() {
	if (started) return;
	started = true;

	supabase.auth.onAuthStateChange((event, session) => {
		const userId = session?.user.id ?? null;
		if (event === "PASSWORD_RECOVERY") {
			useSessionStore.setState({ status: "recovery", userId });
			return;
		}
		if (event === "SIGNED_OUT") {
			// 다른 사람이 같은 기기로 로그인해도 이전 데이터가 보이지 않게 비웁니다.
			queryClient.clear();
		}
		useSessionStore.setState((state) => ({
			// 재설정 화면에 있는 동안 들어오는 토큰 갱신 이벤트는 화면을 바꾸지 않습니다.
			status:
				state.status === "recovery" && userId ? "recovery" : userId ? "signed-in" : "signed-out",
			userId,
		}));
	});
}

/** 새 비밀번호를 정했으면 재설정 화면을 닫고 앱으로 들어갑니다. */
export function finishRecovery() {
	window.history.replaceState(null, "", window.location.pathname);
	useSessionStore.setState((state) => ({
		status: state.userId ? "signed-in" : "signed-out",
	}));
}

/** 지금 로그인한 사람의 id. 로그인 화면 밖(앱 안)에서는 항상 있습니다. */
export function useMyId() {
	return useSessionStore((state) => state.userId);
}
