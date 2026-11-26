import { os } from "./orpc";
import { partyRouter } from "./routers/party";

export const router = os.router({
	health: os.health.handler(() => ({ status: "ok" as const })),
	party: partyRouter,
});
