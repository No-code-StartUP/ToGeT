import { oc } from "@orpc/contract";
import { z } from "zod";
import { placeUpdateInputSchema } from "./region";

/** 가까운 시설을 고르는 기준이 되는 내 장소. */
export const placeSchema = z.object({
	/** 예: "고양시 덕양구 행신동" */
	name: z.string(),
	lat: z.number(),
	lng: z.number(),
});

/** 로그인한 사람. 가입할 때 정한 닉네임으로 모임과 글에 보입니다. */
export const profileSchema = z.object({
	id: z.string(),
	nickname: z.string(),
	place: placeSchema,
});

export type Profile = z.infer<typeof profileSchema>;

export const profileContract = {
	me: oc
		.route({ method: "GET", path: "/me", summary: "My profile", tags: ["profile"] })
		.output(profileSchema),
	updatePlace: oc
		.route({ method: "PUT", path: "/me/place", summary: "Change my place", tags: ["profile"] })
		.errors({ NOT_FOUND: { message: "No facilities in that region" } })
		.input(placeUpdateInputSchema)
		.output(profileSchema),
};
