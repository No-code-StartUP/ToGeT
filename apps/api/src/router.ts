import { os } from "./orpc";
import { chatRouter } from "./routers/chat";
import { facilityRouter } from "./routers/facility";
import { feedbackRouter } from "./routers/feedback";
import { partyRouter } from "./routers/party";
import { postRouter } from "./routers/post";
import { profileRouter } from "./routers/profile";
import { recordRouter } from "./routers/record";
import { regionRouter } from "./routers/region";

export const router = os.router({
	health: os.health.handler(() => ({ status: "ok" as const })),
	profile: profileRouter,
	party: partyRouter,
	facility: facilityRouter,
	region: regionRouter,
	post: postRouter,
	record: recordRouter,
	chat: chatRouter,
	feedback: feedbackRouter,
});
