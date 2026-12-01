import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronLeft } from "lucide-react";
import { PartyCreateForm } from "@/features/party/create";
import { PlaceChangeDialog } from "@/features/place/change";

export const PartyCreatePage: ActivityComponentType<"PartyCreatePage"> = () => {
	const { pop } = useFlow();

	return (
		<AppScreen backgroundColor="var(--background)">
			<PartyCreateForm
				onCreated={() => pop()}
				placeChanger={
					<PlaceChangeDialog className="text-[13px] font-medium text-black">변경</PlaceChangeDialog>
				}
				header={
					<header className="flex h-[41px] items-center gap-2">
						<button type="button" aria-label="뒤로" onClick={() => pop()}>
							<ChevronLeft className="size-6 text-primary" strokeWidth={1.8} aria-hidden />
						</button>
						<h1 className="text-xl leading-[29px] font-bold text-primary">모임 글 등록</h1>
					</header>
				}
			/>
		</AppScreen>
	);
};
