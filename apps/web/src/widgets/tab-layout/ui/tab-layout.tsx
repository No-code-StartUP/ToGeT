import type { RegisteredActivityName } from "@stackflow/config";
import { AppScreen } from "@stackflow/plugin-basic-ui";
import { useFlow } from "@stackflow/react";
import { Calendar, House, MessageCircle, MessageSquareText } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib";
import { circlePlusIcon } from "@/shared/ui";

const tabs = [
	{ activity: "HomePage", label: "홈", icon: House },
	{ activity: "CommunityPage", label: "커뮤니티", icon: MessageSquareText },
	{ activity: "ChatListPage", label: "채팅", icon: MessageCircle },
	{ activity: "RecordsPage", label: "기록", icon: Calendar },
] as const satisfies { activity: RegisteredActivityName; label: string; icon: unknown }[];

type TabActivity = (typeof tabs)[number]["activity"];

type TabLayoutProps = {
	/** 지금 화면. 하단 탭에서 굵게 표시됩니다. */
	current: TabActivity;
	/** 오른쪽 아래 + 버튼. 넘기지 않으면 버튼이 없습니다. */
	fab?: { label: string; onClick: () => void };
	children: ReactNode;
};

/** 하단 탭이 있는 화면의 뼈대: 스크롤되는 본문, 떠 있는 + 버튼, 하단 탭. */
export function TabLayout({ current, fab, children }: TabLayoutProps) {
	const { replace } = useFlow();

	return (
		<AppScreen backgroundColor="var(--background)">
			<div className="flex h-full flex-col">
				<main className="relative flex-1 overflow-y-auto px-5 pt-[22px] pb-24">{children}</main>

				<div className="relative">
					{fab && (
						<button
							type="button"
							aria-label={fab.label}
							onClick={fab.onClick}
							className="absolute right-[10px] bottom-[calc(100%+12px)] rounded-full transition-transform active:scale-95"
						>
							<img src={circlePlusIcon} alt="" width={57} height={57} />
						</button>
					)}
					<nav
						className="flex h-[68px] shrink-0 bg-card pb-[env(safe-area-inset-bottom)]"
						aria-label="주요 메뉴"
					>
						{tabs.map(({ activity, label, icon: Icon }) => {
							const active = activity === current;
							return (
								<button
									key={activity}
									type="button"
									aria-current={active ? "page" : undefined}
									onClick={() => !active && replace(activity, {}, { animate: false })}
									className={cn(
										"flex flex-1 flex-col items-center justify-center gap-1 text-[11px] leading-[15px]",
										active ? "font-bold text-black" : "font-medium text-muted-foreground",
									)}
								>
									<Icon className="size-6" strokeWidth={1.7} aria-hidden />
									{label}
								</button>
							);
						})}
					</nav>
				</div>
			</div>
		</AppScreen>
	);
}
