import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { PostFeed } from "@/widgets/post-feed";
import { TabLayout } from "@/widgets/tab-layout";

export const CommunityPage: ActivityComponentType<"CommunityPage"> = () => {
	const { push } = useFlow();
	return (
		<TabLayout
			current="CommunityPage"
			fab={{ label: "글쓰기", onClick: () => push("PostCreatePage", {}) }}
		>
			<h1 className="mb-4 text-[22px] leading-[31px] font-bold text-primary">커뮤니티</h1>
			<PostFeed onOpen={(postId) => push("PostDetailPage", { postId })} />
		</TabLayout>
	);
};
