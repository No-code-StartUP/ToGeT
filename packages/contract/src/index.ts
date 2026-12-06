import { oc } from "@orpc/contract";
import { z } from "zod";
import { chatContract } from "./chat";
import { facilityContract } from "./facility";
import { feedbackContract } from "./feedback";
import { partyContract } from "./party";

export { categoryFromText, SPORT_RULES, sportFromText } from "./party-guess";

import { postContract } from "./post";
import { profileContract } from "./profile";
import { recordContract } from "./record";
import { regionContract } from "./region";

/**
 * The single source of truth for the API: every procedure's path, input and
 * output lives here. `apps/api` implements it, `apps/web` calls it — both get
 * the same types, so a change here is a type error on both sides until fixed.
 */
export const contract = {
	health: oc
		.route({ method: "GET", path: "/health", summary: "Health check", tags: ["system"] })
		.output(z.object({ status: z.literal("ok") })),
	profile: profileContract,
	party: partyContract,
	facility: facilityContract,
	region: regionContract,
	post: postContract,
	record: recordContract,
	chat: chatContract,
	feedback: feedbackContract,
};

export type Contract = typeof contract;
export {
	newPasswordInputSchema,
	nicknameSchema,
	passwordResetInputSchema,
	signInInputSchema,
	signUpInputSchema,
} from "./auth";
export {
	type ChatMessage,
	type ChatRoom,
	type ChatRoomSummary,
	chatImageInputSchema,
	chatMessageSchema,
	chatRoomSchema,
	chatSendInputSchema,
	type GroupMessage,
	type GroupRoom,
	type GroupRoomSummary,
	type GuestStatus,
	guestStatusSchema,
} from "./chat";
export { type Facility, type FacilitySort, facilitySchema, facilitySortSchema } from "./facility";
export {
	type Attendance,
	type Concern,
	concernSchema,
	FEEDBACK_DAYS,
	type FeedbackTarget,
	feedbackSubmitInputSchema,
	type Praise,
	type PublicRecord,
	praiseSchema,
} from "./feedback";
export { imageFileSchema, MAX_CHAT_IMAGE_BYTES } from "./image";
export {
	type JoinMode,
	joinModeSchema,
	MAX_PARTY_PHOTOS,
	type MyParty,
	myPartySchema,
	type Party,
	type PartyCategory,
	type PartyCreateInput,
	type PartyDetail,
	type PartyListItem,
	type PartySort,
	partyCategorySchema,
	partyCreateInputSchema,
	partyJoinInputSchema,
	partyListItemSchema,
	partySchema,
	partySortSchema,
	type Sport,
	sportSchema,
} from "./party";
export {
	type Comment,
	commentCreateInputSchema,
	commentSchema,
	type Post,
	type PostCategory,
	type PostSort,
	postCategorySchema,
	postCreateInputSchema,
	postSchema,
	postSortSchema,
	postUpdateInputSchema,
} from "./post";
export { type Profile, profileSchema } from "./profile";
export {
	type RecordOverview,
	type Review,
	recordOverviewSchema,
	reviewCreateInputSchema,
	reviewSchema,
	type Visit,
	visitSchema,
} from "./record";
export { placeUpdateInputSchema } from "./region";
