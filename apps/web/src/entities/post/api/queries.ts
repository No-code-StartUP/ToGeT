import type { PostCategory, PostSort } from "@app/contract";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

export function usePostsQuery(input: { category?: PostCategory; query?: string; sort?: PostSort }) {
	return useQuery({
		...orpc.post.list.queryOptions({ input }),
		// 검색어를 바꾸는 동안 이전 목록을 보여줘서 화면이 깜빡이지 않게 합니다.
		placeholderData: keepPreviousData,
	});
}

/** 글 하나와 댓글. */
export function usePostQuery(id: string) {
	return useQuery(orpc.post.get.queryOptions({ input: { id } }));
}
