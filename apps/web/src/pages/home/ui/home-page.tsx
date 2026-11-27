import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { locationStarIcon, togetLogo } from "@/shared/ui";
import { PartyFeed } from "@/widgets/party-feed";
import { TabLayout } from "@/widgets/tab-layout";

export const HomePage: ActivityComponentType<"HomePage"> = () => {
	const { push } = useFlow();

	return (
		<TabLayout
			current="HomePage"
			fab={{ label: "모임 글 등록", onClick: () => push("PartyCreatePage", {}) }}
		>
			<header className="flex flex-col gap-4">
				<h1 className="flex h-[31px] items-center">
					<img src={togetLogo} alt="ToGeT" width={58} height={19} />
				</h1>
				<button
					type="button"
					className="flex w-fit items-center gap-0.5"
					aria-label="동네 선택: 고양시"
					onClick={() => toast("곧 다른 동네도 고를 수 있어요")}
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
		</TabLayout>
	);
};
