import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { ChevronDown } from "lucide-react";
import { circlePlusIcon, locationStarIcon, togetLogo } from "@/shared/ui";
import { PartyFeed } from "@/widgets/party-feed";
import { TabBar } from "@/widgets/tab-bar";

export const HomePage: ActivityComponentType<"HomePage"> = () => {
	return (
		<AppScreen backgroundColor="var(--background)">
			<div className="flex h-full flex-col">
				<main className="relative flex-1 overflow-y-auto px-5 pt-[22px] pb-24">
					<header className="flex flex-col gap-4">
						<h1 className="flex h-[31px] items-center">
							<img src={togetLogo} alt="ToGeT" width={58} height={19} />
						</h1>
						<button
							type="button"
							className="flex w-fit items-center gap-0.5"
							aria-label="동네 선택: 고양시"
						>
							<img src={locationStarIcon} alt="" width={21} height={21} />
							<span className="text-[22px] leading-[31px] font-bold text-primary">고양시</span>
							<ChevronDown
								className="ml-2 size-6 text-muted-foreground"
								strokeWidth={1.5}
								aria-hidden
							/>
						</button>
					</header>
					<div className="mt-4">
						<PartyFeed />
					</div>
				</main>

				<div className="relative">
					<button
						type="button"
						aria-label="모임팟 만들기"
						className="absolute right-[10px] bottom-[calc(100%+12px)] rounded-full transition-transform active:scale-95"
					>
						<img src={circlePlusIcon} alt="" width={57} height={57} />
					</button>
					<TabBar current="home" />
				</div>
			</div>
		</AppScreen>
	);
};
