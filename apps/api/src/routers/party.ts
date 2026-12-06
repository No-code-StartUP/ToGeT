import { MAX_PARTY_PHOTOS } from "@app/contract";
import { and, asc, desc, eq, getTableColumns, gt, isNull, lte, ne, or, sql } from "drizzle-orm";
import { publicRecords } from "../attendance";
import { type Db, schema } from "../db";
import { describeAccess, distanceMetersSql, facilityLabel } from "../geo";
import { authed } from "../orpc";
import { type ImageStorage, imageExtension } from "../storage";
import { findFacility } from "./facility";
import { myPlace } from "./profile";

/** 홈에서 "우리 동네" 모임으로 보는 거리. */
const NEARBY_METERS = 20_000;

const {
	chatMessages,
	chatRooms,
	facilities,
	parties,
	partyMembers,
	partyPhotos,
	partyRequests,
	profiles,
} = schema;

/**
 * 모임 행에 모임장 닉네임을 붙여 계약의 `Party` 모양으로 고릅니다. 만날 곳은 모임장과
 * 참여자에게만 보여야 해서 여기서는 빼고, 상세에서 따로 줍니다.
 */
export function selectParties(db: Db) {
	const { meetingPoint: _, ...columns } = getTableColumns(parties);
	return db
		.select({ ...columns, hostName: profiles.nickname })
		.from(parties)
		.innerJoin(profiles, eq(parties.hostId, profiles.id));
}

type MyRole = "host" | "member" | "pending" | "rejected" | "none";

/** 모임 상세. 없으면 null. */
async function partyDetail(db: Db, storage: ImageStorage, userId: string, id: string) {
	const [party] = await selectParties(db).where(eq(parties.id, id));
	if (!party) return null;
	const [members, facility, [request], [secret], history, photoRows] = await Promise.all([
		db
			.select({ id: profiles.id, nickname: profiles.nickname })
			.from(partyMembers)
			.innerJoin(profiles, eq(partyMembers.userId, profiles.id))
			.where(eq(partyMembers.partyId, id))
			.orderBy(asc(partyMembers.joinedAt)),
		party.facilityId ? findFacility(db, userId, party.facilityId) : null,
		db
			.select({ status: partyRequests.status })
			.from(partyRequests)
			.where(and(eq(partyRequests.partyId, id), eq(partyRequests.userId, userId))),
		db.select({ meetingPoint: parties.meetingPoint }).from(parties).where(eq(parties.id, id)),
		hostHistory(db, party.hostId, id),
		db
			.select({ id: partyPhotos.id, path: partyPhotos.path })
			.from(partyPhotos)
			.where(eq(partyPhotos.partyId, id))
			.orderBy(asc(partyPhotos.createdAt)),
	]);
	// 이 모임의 인증샷과 지난 모임의 대표 사진을 한 번에 서명합니다.
	const urls = await storage.signedUrls([
		...photoRows.map((p) => p.path),
		...history.recent.flatMap((p) => (p.photoPath ? [p.photoPath] : [])),
	]);
	const myRole: MyRole =
		party.hostId === userId
			? "host"
			: members.some((m) => m.id === userId)
				? "member"
				: (request?.status ?? "none");
	const meetingPoint = secret?.meetingPoint || null;
	const records = await publicRecords(db, [party.hostId, ...members.map((m) => m.id)]);
	const attendanceOf = (id: string) => records.get(id)?.attendance ?? { attended: 0, total: 0 };
	const canSee = myRole === "host" || myRole === "member";
	return {
		party,
		facility,
		members: [
			{
				id: party.hostId,
				nickname: party.hostName,
				isHost: true,
				attendance: attendanceOf(party.hostId),
			},
			...members.map((m) => ({ ...m, isHost: false, attendance: attendanceOf(m.id) })),
		],
		myRole,
		isFull: party.memberCount >= party.capacity,
		meetingPoint: canSee ? meetingPoint : null,
		meetingPointLocked: !canSee && meetingPoint !== null,
		hostHistory: {
			count: history.count,
			recent: history.recent.map(({ photoPath, ...row }) => ({
				...row,
				photoUrl: photoPath ? (urls.get(photoPath) ?? null) : null,
			})),
		},
		photos: photoRows.flatMap((p) => {
			const url = urls.get(p.path);
			return url ? [{ id: p.id, url }] : [];
		}),
		canAddPhoto:
			canSee && Date.parse(party.startsAt) <= Date.now() && photoRows.length < MAX_PARTY_PHOTOS,
	};
}

/**
 * 하위 쿼리에서 바깥 모임의 id. Drizzle은 표 하나만 고르는 쿼리에서 칸 이름 앞의 표 이름을
 * 떼서(`"id"`), 하위 쿼리 안에서는 party_photos.id로 읽힙니다. 그래서 표 이름까지 적습니다.
 */
const partyIdColumn = sql`${sql.identifier("parties")}.${sql.identifier("id")}`;

/** 모임장이 전에 연, 이미 끝난 모임 수와 최근 5개(몇 번째 모임이었는지 포함). */
async function hostHistory(db: Db, hostId: string, exceptId: string) {
	const ended = and(
		eq(parties.hostId, hostId),
		lte(parties.endsAt, sql`now()`),
		ne(parties.id, exceptId),
	);
	const rows = await db
		.select({
			id: parties.id,
			title: parties.title,
			place: parties.place,
			startsAt: parties.startsAt,
			memberCount: parties.memberCount,
			photoPath: sql<string | null>`(
				select pp.path from ${partyPhotos} pp where pp.party_id = ${partyIdColumn}
				order by pp.created_at limit 1
			)`,
			round: sql<number>`(row_number() over (order by ${parties.startsAt}))::int`,
			count: sql<number>`(count(*) over ())::int`,
		})
		.from(parties)
		.where(ended)
		.orderBy(desc(parties.startsAt))
		.limit(5);
	return {
		count: rows[0]?.count ?? 0,
		recent: rows.map(({ count: _, ...row }) => row),
	};
}

/** 모임장과 손님의 대화방(없으면 만듦). */
export async function ensureChatRoom(db: Db, partyId: string, guestId: string) {
	await db.insert(chatRooms).values({ partyId, guestId }).onConflictDoNothing();
	const [room] = await db
		.select({ id: chatRooms.id })
		.from(chatRooms)
		.where(and(eq(chatRooms.partyId, partyId), eq(chatRooms.guestId, guestId)));
	if (!room) throw new Error("Chat room was not created");
	return room.id;
}

/** 확정·거절을 대화방에 남깁니다(신청할 때 방이 생기므로 보통 있음). */
async function noteInRoom(db: Db, partyId: string, guestId: string, hostId: string, body: string) {
	const roomId = await ensureChatRoom(db, partyId, guestId);
	await db.insert(chatMessages).values({ roomId, senderId: hostId, body });
}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type JoinOutcome =
	| "joined"
	| "requested"
	| "already"
	| "NOT_FOUND"
	| "OWN_PARTY"
	| "FULL"
	| "REJECTED";

/**
 * 참여(바로 참여) 또는 신청(승인제). 모임 행을 잠가서 마지막 자리를 두 사람이 동시에
 * 가져가지 못하게 합니다. 실패는 계약의 에러 이름으로 돌려줍니다.
 */
async function joinOrRequest(
	tx: Tx,
	partyId: string,
	userId: string,
	message: string,
): Promise<JoinOutcome> {
	const [party] = await tx
		.select({
			hostId: parties.hostId,
			memberCount: parties.memberCount,
			capacity: parties.capacity,
			joinMode: parties.joinMode,
		})
		.from(parties)
		.where(eq(parties.id, partyId))
		.for("update");
	if (!party) return "NOT_FOUND";
	if (party.hostId === userId) return "OWN_PARTY";
	const [[member], [request]] = await Promise.all([
		tx
			.select({ userId: partyMembers.userId })
			.from(partyMembers)
			.where(and(eq(partyMembers.partyId, partyId), eq(partyMembers.userId, userId))),
		tx
			.select({ status: partyRequests.status })
			.from(partyRequests)
			.where(and(eq(partyRequests.partyId, partyId), eq(partyRequests.userId, userId))),
	]);
	if (member) return "already";
	if (request?.status === "rejected") return "REJECTED";
	if (request) return "already";
	if (party.memberCount >= party.capacity) return "FULL";

	if (party.joinMode === "approval") {
		await tx.insert(partyRequests).values({ partyId, userId, message });
		return "requested";
	}
	await tx.insert(partyMembers).values({ partyId, userId });
	await tx
		.update(parties)
		.set({ memberCount: sql`${parties.memberCount} + 1` })
		.where(eq(parties.id, partyId));
	return "joined";
}

export const partyRouter = {
	/** 내 장소에서 가까운(시설이 20km 안), 아직 끝나지 않은 모임만. 정렬은 `sort`. */
	list: authed.party.list.handler(async ({ context, input }) => {
		const place = await myPlace(context.db, context.userId);
		const distance = distanceMetersSql(facilities.lat, facilities.lng, place);
		const order = {
			latest: [desc(parties.createdAt)],
			// 장소 없는 모임은 맨 뒤.
			nearby: [sql`${distance} asc nulls last`, desc(parties.createdAt)],
			// 다가오는 모임을 가까운 일정부터.
			soonest: [asc(parties.startsAt)],
		}[input.sort];
		const { meetingPoint: _, ...columns } = getTableColumns(parties);
		const rows = await context.db
			.select({ ...columns, hostName: profiles.nickname, distance })
			.from(parties)
			.innerJoin(profiles, eq(parties.hostId, profiles.id))
			.leftJoin(facilities, eq(parties.facilityId, facilities.id))
			.where(
				and(
					input.category ? eq(parties.category, input.category) : undefined,
					or(isNull(parties.facilityId), lte(distance, NEARBY_METERS)),
					// 끝난 모임은 홈에서 빼고 기록 탭에서 봅니다.
					gt(parties.endsAt, sql`now()`),
				),
			)
			.orderBy(...order);
		return rows.map(({ distance: meters, ...party }) => ({
			...party,
			access: meters === null ? null : describeAccess(meters),
		}));
	}),

	mine: authed.party.mine.handler(async ({ context }) => {
		const me = context.userId;
		const role = sql<"host" | "member" | "pending">`case
			when ${parties.hostId} = ${me} then 'host'
			when exists (select 1 from ${partyMembers} m where m.party_id = ${parties.id} and m.user_id = ${me}) then 'member'
			else 'pending' end`;
		const mineWhere = or(
			eq(parties.hostId, me),
			sql`exists (select 1 from ${partyMembers} m where m.party_id = ${parties.id} and m.user_id = ${me})`,
			sql`exists (select 1 from ${partyRequests} r where r.party_id = ${parties.id} and r.user_id = ${me} and r.status = 'pending')`,
		);
		const { meetingPoint: _, ...columns } = getTableColumns(parties);
		const select = () =>
			context.db
				.select({ ...columns, hostName: profiles.nickname, myRole: role })
				.from(parties)
				.innerJoin(profiles, eq(parties.hostId, profiles.id));
		const [upcoming, past] = await Promise.all([
			select()
				.where(and(mineWhere, gt(parties.endsAt, sql`now()`)))
				.orderBy(asc(parties.startsAt)),
			// 끝난 신청 대기는 의미가 없어서 모임장·참여자로 함께한 모임만.
			select()
				.where(
					and(
						lte(parties.endsAt, sql`now()`),
						or(
							eq(parties.hostId, me),
							sql`exists (select 1 from ${partyMembers} m where m.party_id = ${parties.id} and m.user_id = ${me})`,
						),
					),
				)
				.orderBy(desc(parties.startsAt))
				.limit(10),
		]);
		return [...upcoming, ...past];
	}),

	get: authed.party.get.handler(async ({ context, input, errors }) => {
		const detail = await partyDetail(context.db, context.storage, context.userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	join: authed.party.join.handler(async ({ context, input, errors }) => {
		const { db, storage, userId } = context;
		const outcome = await db.transaction((tx) =>
			joinOrRequest(tx, input.id, userId, input.message),
		);
		if (outcome !== "joined" && outcome !== "requested" && outcome !== "already") {
			throw errors[outcome]();
		}
		// 신청하면 모임장과 대화방이 열리고, 한마디가 있으면 첫 메시지로 갑니다.
		if (outcome === "requested") {
			const roomId = await ensureChatRoom(db, input.id, userId);
			if (input.message) {
				await db.insert(chatMessages).values({ roomId, senderId: userId, body: input.message });
			}
		}
		const detail = await partyDetail(db, storage, userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	approve: authed.party.approve.handler(async ({ context, input, errors }) => {
		const { db, storage, userId } = context;
		const hostId = await db.transaction(async (tx) => {
			const [party] = await tx
				.select({
					hostId: parties.hostId,
					memberCount: parties.memberCount,
					capacity: parties.capacity,
				})
				.from(parties)
				.where(eq(parties.id, input.id))
				.for("update");
			if (!party) throw errors.NOT_FOUND();
			if (party.hostId !== userId) throw errors.NOT_HOST();
			const removed = await tx
				.delete(partyRequests)
				.where(
					and(
						eq(partyRequests.partyId, input.id),
						eq(partyRequests.userId, input.userId),
						eq(partyRequests.status, "pending"),
					),
				)
				.returning({ userId: partyRequests.userId });
			if (removed.length === 0) throw errors.NOT_FOUND();
			if (party.memberCount >= party.capacity) throw errors.FULL();
			await tx.insert(partyMembers).values({ partyId: input.id, userId: input.userId });
			await tx
				.update(parties)
				.set({ memberCount: sql`${parties.memberCount} + 1` })
				.where(eq(parties.id, input.id));
			return party.hostId;
		});
		await noteInRoom(db, input.id, input.userId, hostId, "참여를 확정했어요");
		const detail = await partyDetail(db, storage, userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	addPhoto: authed.party.addPhoto.handler(async ({ context, input, errors }) => {
		const { db, storage, userId } = context;
		const before = await partyDetail(db, storage, userId, input.id);
		if (!before) throw errors.NOT_FOUND();
		const started = Date.parse(before.party.startsAt) <= Date.now();
		if (!started || (before.myRole !== "host" && before.myRole !== "member")) {
			throw errors.NOT_ALLOWED();
		}
		if (!before.canAddPhoto) throw errors.TOO_MANY();
		// zod가 타입만 간단히 선언한 File이라, 실제 값(Blob)으로 다룹니다.
		const file = input.file as unknown as Blob;
		const path = `parties/${input.id}/${crypto.randomUUID()}.${imageExtension(file.type)}`;
		await storage.upload(path, file, file.type);
		await db.insert(partyPhotos).values({ partyId: input.id, uploaderId: userId, path });
		const detail = await partyDetail(db, storage, userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	reject: authed.party.reject.handler(async ({ context, input, errors }) => {
		const { db, storage, userId } = context;
		const [party] = await db
			.select({ hostId: parties.hostId })
			.from(parties)
			.where(eq(parties.id, input.id));
		if (!party) throw errors.NOT_FOUND();
		if (party.hostId !== userId) throw errors.NOT_HOST();
		const updated = await db
			.update(partyRequests)
			.set({ status: "rejected" })
			.where(
				and(
					eq(partyRequests.partyId, input.id),
					eq(partyRequests.userId, input.userId),
					eq(partyRequests.status, "pending"),
				),
			)
			.returning({ userId: partyRequests.userId });
		if (updated.length === 0) throw errors.NOT_FOUND();
		await noteInRoom(db, input.id, input.userId, userId, "이번 모임은 함께하기 어려워요");
		const detail = await partyDetail(db, storage, userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	leave: authed.party.leave.handler(async ({ context, input, errors }) => {
		const { db, storage, userId } = context;
		await db.transaction(async (tx) => {
			const [party] = await tx
				.select({ hostId: parties.hostId })
				.from(parties)
				.where(eq(parties.id, input.id))
				.for("update");
			if (!party) throw errors.NOT_FOUND();
			if (party.hostId === userId) throw errors.OWN_PARTY();
			// 신청 중이면 신청을 거둡니다(거절된 기록은 남김).
			await tx
				.delete(partyRequests)
				.where(
					and(
						eq(partyRequests.partyId, input.id),
						eq(partyRequests.userId, userId),
						eq(partyRequests.status, "pending"),
					),
				);
			const removed = await tx
				.delete(partyMembers)
				.where(and(eq(partyMembers.partyId, input.id), eq(partyMembers.userId, userId)))
				.returning({ userId: partyMembers.userId });
			if (removed.length > 0) {
				await tx
					.update(parties)
					.set({ memberCount: sql`${parties.memberCount} - 1` })
					.where(eq(parties.id, input.id));
			}
		});
		const detail = await partyDetail(db, storage, userId, input.id);
		if (!detail) throw errors.NOT_FOUND();
		return detail;
	}),

	create: authed.party.create.handler(async ({ context, input, errors }) => {
		// 원본에서 빠진(active=false) 시설에는 새 모임을 열 수 없습니다.
		const facility = await context.db.query.facilities.findFirst({
			where: and(eq(facilities.id, input.facilityId), eq(facilities.active, true)),
		});
		if (!facility) throw errors.NOT_FOUND();

		const [inserted] = await context.db
			.insert(parties)
			.values({
				...input,
				meetingPoint: input.meetingPoint || null,
				hostId: context.userId,
				place: facilityLabel(facility),
				memberCount: 1,
			})
			.returning({ id: parties.id });
		if (!inserted) throw new Error("Insert returned no row");
		const [party] = await selectParties(context.db).where(eq(parties.id, inserted.id));
		if (!party) throw new Error("Inserted party not found");
		return party;
	}),
};
