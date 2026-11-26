import { Calendar, House, MessageSquareText } from "lucide-react";
import { cn } from "@/shared/lib";

const tabs = [
	{ key: "home", label: "홈", icon: House },
	{ key: "community", label: "커뮤니티", icon: MessageSquareText },
	{ key: "records", label: "기록", icon: Calendar },
] as const;

export type TabKey = (typeof tabs)[number]["key"];

/** 하단 내비게이션. 아직 홈 화면만 있어서 다른 탭은 이동하지 않습니다. */
export function TabBar({ current }: { current: TabKey }) {
	return (
		<nav
			className="flex h-[68px] shrink-0 bg-card pb-[env(safe-area-inset-bottom)]"
			aria-label="주요 메뉴"
		>
			{tabs.map(({ key, label, icon: Icon }) => {
				const active = key === current;
				return (
					<button
						key={key}
						type="button"
						aria-current={active ? "page" : undefined}
						className={cn(
							"flex flex-1 flex-col items-center justify-center gap-1 text-[11px] leading-[15px]",
							active ? "font-bold text-black" : "font-medium text-muted-foreground",
						)}
					>
						<Icon className="size-6" strokeWidth={1.5} aria-hidden />
						{label}
					</button>
				);
			})}
		</nav>
	);
}
