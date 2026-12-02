import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronDown } from "lucide-react";
import { useMeQuery } from "@/entities/session";
import { PlaceChangeDialog } from "@/features/place/change";
import { locationStarIcon, togetLogo } from "@/shared/ui";
import { PartyFeed } from "@/widgets/party-feed";
import { TabLayout } from "@/widgets/tab-layout";

export const HomePage: ActivityComponentType<"HomePage"> = () => {
	const { push } = useFlow();
	const me = useMeQuery();
	const placeName = me.data?.place.name ?? "";
	// "고양시 덕양구 행신동" → "행신동". 머리에는 마지막 낱말만 크게 보입니다.
	const shortName = placeName.split(" ").at(-1) ?? "";

	return (
		<TabLayout
			current="HomePage"
			fab={{ label: "모임 글 등록", onClick: () => push("PartyCreatePage", {}) }}
		>
			<header className="flex flex-col gap-4">
				<h1 className="flex h-[31px] items-center">
					<img src={togetLogo} alt="ToGeT" width={58} height={19} />
				</h1>
				<PlaceChangeDialog
					className="flex w-fit items-center gap-0.5"
					aria-label={`내 장소: ${placeName}. 바꾸기`}
				>
					<img src={locationStarIcon} alt="" width={21} height={21} />
					<span className="text-[22px] leading-[31px] font-bold text-primary">{shortName}</span>
					<ChevronDown
						className="ml-2 size-6 text-muted-foreground"
						strokeWidth={1.5}
						aria-hidden
					/>
				</PlaceChangeDialog>
			</header>
			<div className="mt-4">
				<PartyFeed />
			</div>
		</TabLayout>
	);
};
