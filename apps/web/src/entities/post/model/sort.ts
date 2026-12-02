import type { PostSort } from "@app/contract";

/** 글 목록 정렬 이름. 앞의 것이 기본값입니다. */
export const postSortLabels = {
	latest: "최신순",
	likes: "공감순",
	comments: "댓글순",
} as const satisfies Record<PostSort, string>;
