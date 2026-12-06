import { AppScreen } from "@stackflow/plugin-basic-ui";
import type { ActivityComponentType } from "@stackflow/react";
import { useFlow } from "@stackflow/react";
import { ChevronLeft } from "lucide-react";
import { usePostQuery } from "@/entities/post";
import { PostWriteForm } from "@/features/post/write";
import { Skeleton } from "@/shared/ui";

export const PostEditPage: ActivityComponentType<"PostEditPage"> = ({ params }) => {
	const { pop } = useFlow();
	const { data, isPending, isError } = usePostQuery(params.postId);
	const header = (
		<header className="flex h-[41px] items-center gap-2">
			<button type="button" aria-label="뒤로" onClick={() => pop()}>
				<ChevronLeft className="size-6 text-primary" strokeWidth={1.8} aria-hidden />
			</button>
			<h1 className="text-xl leading-[29px] font-bold text-primary">글 고치기</h1>
		</header>
	);
	return (
		<AppScreen backgroundColor="var(--background)">
			{isPending ? (
				<div className="flex flex-col gap-4 p-5">
					{header}
					<Skeleton className="h-[300px] rounded-2xl bg-card" />
				</div>
			) : isError || !data.post.isMine ? (
				<div className="flex flex-col gap-4 p-5">
					{header}
					<p className="py-10 text-center text-sm text-muted-foreground">글을 고칠 수 없어요.</p>
				</div>
			) : (
				<PostWriteForm post={data.post} header={header} onWritten={() => pop()} />
			)}
		</AppScreen>
	);
};
