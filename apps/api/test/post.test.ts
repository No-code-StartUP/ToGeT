import { isDefinedError, safe } from "@orpc/client";
import { beforeAll, describe, expect, it } from "vitest";
import { schema } from "../src/db";
import { clientAs, createUser, db } from "./client";

let meId: string;

beforeAll(async () => {
	meId = await createUser("나");
	const rally = await createUser("주말랠리");
	const student = await createUser("공부하는이웃");
	await db.insert(schema.posts).values([
		{
			id: "tip",
			category: "tip",
			title: "배드민턴장 준비물",
			body: "라켓을 챙겨요",
			authorId: rally,
			createdAt: "2026-11-24T00:00:00.000Z",
		},
		{
			id: "question",
			category: "question",
			title: "세미나실 예약",
			body: "혼자 예약해도 되나요?",
			authorId: student,
			createdAt: "2026-11-24T01:00:00.000Z",
		},
	]);
});

describe("post API", () => {
	it("lists posts newest first with author nicknames", async () => {
		const list = await clientAs(meId).post.list({});
		expect(list.map((p) => [p.id, p.authorName])).toEqual([
			["question", "공부하는이웃"],
			["tip", "주말랠리"],
		]);
	});

	it("filters by category", async () => {
		const list = await clientAs(meId).post.list({ category: "tip" });
		expect(list.map((p) => p.id)).toEqual(["tip"]);
	});

	it("searches titles and bodies", async () => {
		const me = clientAs(meId);
		expect((await me.post.list({ query: "라켓" })).map((p) => p.id)).toEqual(["tip"]);
		expect((await me.post.list({ query: "세미나" })).map((p) => p.id)).toEqual(["question"]);
		expect(await me.post.list({ query: "없는 글" })).toEqual([]);
		expect(await me.post.list({ query: "%_\\" })).toEqual([
			expect.objectContaining({ id: "question" }),
			expect.objectContaining({ id: "tip" }),
		]);
	});
});

describe("writing, comments and likes", () => {
	it("writes a post as me and shows it first", async () => {
		const post = await clientAs(meId).post.create({
			category: "tip",
			title: "세미나실 꿀팁",
			body: "오전에 가면 한산해요",
		});
		expect(post).toMatchObject({ authorName: "나", isMine: true, likeCount: 0, likedByMe: false });
		expect((await clientAs(meId).post.list({}))[0]?.id).toBe(post.id);
	});

	it("rejects an empty title or body", async () => {
		const [error] = await safe(
			clientAs(meId).post.create({ category: "chat", title: " ", body: "내용" }),
		);
		expect(error).toMatchObject({ code: "BAD_REQUEST" });
	});

	it("adds comments in order and counts them", async () => {
		const other = await createUser("댓글러");
		await clientAs(other).post.comment({ postId: "tip", body: "좋은 정보예요" });
		const mine = await clientAs(meId).post.comment({ postId: "tip", body: "감사해요" });
		expect(mine).toMatchObject({ authorName: "나", isMine: true });

		const { post, comments } = await clientAs(meId).post.get({ id: "tip" });
		expect(post.commentCount).toBe(2);
		expect(comments.map((c) => [c.authorName, c.body, c.isMine])).toEqual([
			["댓글러", "좋은 정보예요", false],
			["나", "감사해요", true],
		]);
	});

	it("toggles a like and keeps it per person", async () => {
		const first = await clientAs(meId).post.toggleLike({ id: "tip" });
		expect(first).toEqual({ liked: true, likeCount: 1 });
		expect((await clientAs(meId).post.get({ id: "tip" })).post.likedByMe).toBe(true);
		const someoneElse = await createUser("이웃");
		expect((await clientAs(someoneElse).post.get({ id: "tip" })).post.likedByMe).toBe(false);

		expect(await clientAs(meId).post.toggleLike({ id: "tip" })).toEqual({
			liked: false,
			likeCount: 0,
		});
	});

	it("returns NOT_FOUND for an unknown post", async () => {
		const [get] = await safe(clientAs(meId).post.get({ id: "missing" }));
		expect(isDefinedError(get) && get.code).toBe("NOT_FOUND");
		const [like] = await safe(clientAs(meId).post.toggleLike({ id: "missing" }));
		expect(isDefinedError(like) && like.code).toBe("NOT_FOUND");
	});

	it("lets only the author edit and delete a post, with its comments and likes", async () => {
		const me = clientAs(meId);
		const mine = await me.post.create({ category: "chat", title: "처음 제목", body: "처음 내용" });
		const edited = await me.post.update({
			id: mine.id,
			category: "tip",
			title: "고친 제목",
			body: "고친 내용",
		});
		expect(edited).toMatchObject({
			id: mine.id,
			category: "tip",
			title: "고친 제목",
			isMine: true,
		});

		const other = await createUser("남");
		await clientAs(other).post.comment({ postId: mine.id, body: "댓글" });
		await clientAs(other).post.toggleLike({ id: mine.id });
		const [notMine] = await safe(
			clientAs(other).post.update({ id: mine.id, category: "chat", title: "x", body: "x" }),
		);
		expect(isDefinedError(notMine) && notMine.code).toBe("NOT_AUTHOR");
		const [cannotDelete] = await safe(clientAs(other).post.remove({ id: mine.id }));
		expect(isDefinedError(cannotDelete) && cannotDelete.code).toBe("NOT_AUTHOR");

		expect(await me.post.remove({ id: mine.id })).toEqual({ id: mine.id });
		const [gone] = await safe(me.post.get({ id: mine.id }));
		expect(isDefinedError(gone) && gone.code).toBe("NOT_FOUND");
		const [missing] = await safe(me.post.remove({ id: mine.id }));
		expect(isDefinedError(missing) && missing.code).toBe("NOT_FOUND");
	});

	it("lets only the comment's author delete it, and recounts", async () => {
		const other = await createUser("다른이");
		const theirs = await clientAs(other).post.comment({ postId: "question", body: "남의 댓글" });
		const mine = await clientAs(meId).post.comment({ postId: "question", body: "내 댓글" });
		const [notMine] = await safe(
			clientAs(meId).post.removeComment({ postId: "question", id: theirs.id }),
		);
		expect(isDefinedError(notMine) && notMine.code).toBe("NOT_AUTHOR");

		await clientAs(meId).post.removeComment({ postId: "question", id: mine.id });
		const { post, comments } = await clientAs(meId).post.get({ id: "question" });
		expect(comments.map((c) => c.body)).toEqual(["남의 댓글"]);
		expect(post.commentCount).toBe(1);
	});
});
