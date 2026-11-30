import type { PostCategory } from "@app/contract";

/** 게시판 분류 이름. 계약의 `postCategorySchema`와 순서가 같습니다. */
export const postCategoryLabels = {
	chat: "잡담",
	tip: "꿀팁",
	question: "질문",
	review: "후기",
} as const satisfies Record<PostCategory, string>;
