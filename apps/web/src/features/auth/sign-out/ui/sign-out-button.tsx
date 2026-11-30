import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/shared/api";

/** 로그아웃 글자 버튼. 세션이 끝나면 로그인 화면으로 바뀝니다. */
export function SignOutButton() {
	const { mutate, isPending } = useMutation({
		mutationFn: async () => {
			const { error } = await supabase.auth.signOut();
			if (error) throw error;
		},
		onError: () => toast.error("로그아웃하지 못했어요. 잠시 후 다시 시도해주세요."),
	});

	return (
		<button
			type="button"
			disabled={isPending}
			onClick={() => mutate()}
			className="text-[13px] leading-[18px] font-medium text-muted-foreground disabled:opacity-50"
		>
			로그아웃
		</button>
	);
}
