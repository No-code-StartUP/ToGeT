import { z } from "zod";

/** 모임팟의 목적. 홈의 목적별 필터와 시설 추천이 이 값으로 나뉩니다. */
export const partyCategorySchema = z.enum(["sports", "study", "music", "culture"], {
	message: "무엇을 함께 할지 골라주세요",
});

export type PartyCategory = z.infer<typeof partyCategorySchema>;
