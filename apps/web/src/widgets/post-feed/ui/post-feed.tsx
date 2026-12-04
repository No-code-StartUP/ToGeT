import { Search } from "lucide-react";
import { useState } from "react";
import { useDebounceValue } from "usehooks-ts";
import {
	PostCard,
	type PostCategory,
	type PostSort,
	postCategoryLabels,
	postSortLabels,
	usePostsQuery,
} from "@/entities/post";
import { Chip, Skeleton, SortMenu } from "@/shared/ui";

const categories = Object.entries(postCategoryLabels) as [PostCategory, string][];

/** 게시글 검색, 분류 필터, 글 목록. 글을 누르면 `onOpen(글 id)`. */
export function PostFeed({ onOpen }: { onOpen: (postId: string) => void }) {
	const [category, setCategory] = useState<PostCategory>();
	const [query, setQuery] = useDebounceValue("", 300);
	const [sort, setSort] = useState<PostSort>("latest");
	const {
		data: posts,
		isPending,
		isError,
	} = usePostsQuery({
		category,
		query: query.trim() || undefined,
		sort,
	});

	return (
		<div className="flex flex-col gap-4">
			<label className="flex h-11 items-center gap-2 rounded-[10px] bg-card px-[13px]">
				<Search className="sr-only" aria-hidden />
				<input
					type="search"
					aria-label="게시글 검색"
					placeholder="게시글 제목이나 내용을 검색해보세요"
					defaultValue=""
					onChange={(e) => setQuery(e.target.value)}
					className="min-w-0 flex-1 bg-transparent text-[13px] leading-[18px] outline-none placeholder:text-muted-foreground"
				/>
			</label>

			<fieldset className="flex min-w-0 gap-[7px] overflow-x-auto" aria-label="게시판 분류">
				<Chip selected={!category} onClick={() => setCategory(undefined)}>
					전체
				</Chip>
				{categories.map(([value, label]) => (
					<Chip key={value} selected={category === value} onClick={() => setCategory(value)}>
						{label}
					</Chip>
				))}
			</fieldset>

			<section className="flex flex-col gap-2.5" aria-labelledby="post-feed-title">
				<div className="flex items-center justify-between">
					<h2 id="post-feed-title" className="text-lg leading-[25px] font-bold">
						우리 동네 이야기
					</h2>
					<SortMenu value={sort} labels={postSortLabels} onChange={setSort} />
				</div>

				{isPending ? (
					Array.from({ length: 3 }, (_, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
						<Skeleton key={i} className="h-[118px] rounded-[14px] bg-card" />
					))
				) : isError ? (
					<p className="py-10 text-center text-sm text-muted-foreground">글을 불러오지 못했어요.</p>
				) : posts.length === 0 ? (
					<p className="py-10 text-center text-sm text-muted-foreground">
						{query ? "검색 결과가 없어요." : "아직 올라온 글이 없어요."}
					</p>
				) : (
					posts.map((post) => (
						<button
							key={post.id}
							type="button"
							className="rounded-[14px] text-left transition-transform active:scale-[0.99]"
							onClick={() => onOpen(post.id)}
						>
							<PostCard post={post} />
						</button>
					))
				)}
			</section>
		</div>
	);
}
