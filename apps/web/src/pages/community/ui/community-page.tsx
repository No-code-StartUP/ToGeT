import type { ActivityComponentType } from "@stackflow/react";
import { toast } from "sonner";
import { PostFeed } from "@/widgets/post-feed";
import { TabLayout } from "@/widgets/tab-layout";

export const CommunityPage: ActivityComponentType<"CommunityPage"> = () => (
	<TabLayout
		current="CommunityPage"
		fab={{ label: "글쓰기", onClick: () => toast("곧 글을 쓸 수 있어요") }}
	>
		<h1 className="mb-4 text-[22px] leading-[31px] font-bold text-primary">커뮤니티</h1>
		<PostFeed />
	</TabLayout>
);
