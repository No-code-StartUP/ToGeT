import { os } from "./orpc";
import { chatRouter } from "./routers/chat";
import { facilityRouter } from "./routers/facility";
import { partyRouter } from "./routers/party";
import { postRouter } from "./routers/post";
import { recordRouter } from "./routers/record";

export const router = os.router({
	health: os.health.handler(() => ({ status: "ok" as const })),
	party: partyRouter,
	facility: facilityRouter,
	post: postRouter,
	record: recordRouter,
	chat: chatRouter,
});
