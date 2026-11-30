import { oc } from "@orpc/contract";
import { z } from "zod";

/** 로그인한 사람. 가입할 때 정한 닉네임으로 모임과 글에 보입니다. */
export const profileSchema = z.object({
	id: z.string(),
	nickname: z.string(),
});

export type Profile = z.infer<typeof profileSchema>;

export const profileContract = {
	me: oc
		.route({ method: "GET", path: "/me", summary: "My profile", tags: ["profile"] })
		.output(profileSchema),
};
