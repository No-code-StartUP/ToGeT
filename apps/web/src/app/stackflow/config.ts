import { defineConfig } from "@stackflow/config";

/**
 * Every screen (activity) is registered here: its name, URL, and params.
 * Adding a screen = add an entry here + a `Register` key below + a component
 * in `stack.tsx`. TypeScript then checks every `push("Name", params)` call.
 */
declare module "@stackflow/config" {
	interface Register {
		HomePage: Record<string, never>;
		CommunityPage: Record<string, never>;
		PostCreatePage: Record<string, never>;
		PostDetailPage: { postId: string };
		PostEditPage: { postId: string };
		RecordsPage: Record<string, never>;
		PartyFeedbackPage: { partyId: string };
		PartyCreatePage: Record<string, never>;
		PartyDetailPage: { partyId: string };
		ChatListPage: Record<string, never>;
		ChatPage: { roomId: string };
		GroupChatPage: { partyId: string };
	}
}

export const config = defineConfig({
	activities: [
		{ name: "HomePage", route: "/" },
		{ name: "CommunityPage", route: "/community" },
		{ name: "PostCreatePage", route: "/posts/new" },
		{ name: "PostDetailPage", route: "/posts/:postId" },
		{ name: "PostEditPage", route: "/posts/:postId/edit" },
		{ name: "RecordsPage", route: "/records" },
		{ name: "PartyFeedbackPage", route: "/parties/:partyId/feedback" },
		{ name: "GroupChatPage", route: "/parties/:partyId/chat" },
		{ name: "PartyCreatePage", route: "/parties/new" },
		{ name: "PartyDetailPage", route: "/parties/:partyId" },
		{ name: "ChatListPage", route: "/chats" },
		{ name: "ChatPage", route: "/chats/:roomId" },
	],
	// 첫 화면은 historySyncPlugin이 URL로 정합니다(맞는 URL이 없으면 stack.tsx의 fallbackActivity).
	transitionDuration: 350,
});
