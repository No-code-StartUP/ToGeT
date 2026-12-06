import { basicUIPlugin } from "@stackflow/plugin-basic-ui";
import { historySyncPlugin } from "@stackflow/plugin-history-sync";
import { basicRendererPlugin } from "@stackflow/plugin-renderer-basic";
import { stackflow } from "@stackflow/react";
import { ChatPage } from "@/pages/chat";
import { ChatListPage } from "@/pages/chat-list";
import { CommunityPage } from "@/pages/community";
import { GroupChatPage } from "@/pages/group-chat";
import { HomePage } from "@/pages/home";
import { PartyCreatePage } from "@/pages/party-create";
import { PartyDetailPage } from "@/pages/party-detail";
import { PartyFeedbackPage } from "@/pages/party-feedback";
import { PostCreatePage } from "@/pages/post-create";
import { PostDetailPage } from "@/pages/post-detail";
import { PostEditPage } from "@/pages/post-edit";
import { RecordsPage } from "@/pages/records";
import { config } from "./config";

export const { Stack } = stackflow({
	config,
	components: {
		HomePage,
		CommunityPage,
		RecordsPage,
		PartyCreatePage,
		PartyDetailPage,
		PartyFeedbackPage,
		PostCreatePage,
		PostDetailPage,
		PostEditPage,
		ChatPage,
		ChatListPage,
		GroupChatPage,
	},
	plugins: [
		basicRendererPlugin(),
		basicUIPlugin({ theme: "cupertino" }),
		historySyncPlugin({
			config,
			fallbackActivity: () => "HomePage",
		}),
	],
});
