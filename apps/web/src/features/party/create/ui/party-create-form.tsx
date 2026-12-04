import type { Sport } from "@app/contract";
import { categoryFromText, partyCreateInputSchema, sportFromText } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { type ReactNode, useEffect, useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
	type Facility,
	FacilityInfo,
	FacilityOption,
	type FacilitySort,
	facilitySortLabels,
	sportLabels,
	useFacilitiesQuery,
} from "@/entities/facility";
import { type PartyCategory, partyCategoryLabels } from "@/entities/party";
import { useMeQuery } from "@/entities/session";
import { orpc } from "@/shared/api";
import { cn } from "@/shared/lib";
import {
	Button,
	Chip,
	ErrorText,
	Field,
	fieldInputClass,
	Skeleton,
	SortMenu,
	sparkleIcon,
	Textarea,
} from "@/shared/ui";
import { defaultSchedule } from "../model/schedule";
import { useCreateParty } from "../model/use-create-party";
import { AiPicks } from "./ai-picks";
import { FacilitySearchDialog } from "./facility-search-dialog";
import { ScheduleField } from "./schedule-field";
import { TagField } from "./tag-field";

const categories = Object.entries(partyCategoryLabels) as [PartyCategory, string][];
const sports = Object.entries(sportLabels) as [Sport, string][];

type PartyCreateFormProps = {
	/** 스크롤 영역 맨 위에 그릴 화면 제목. */
	header: ReactNode;
	/** 내 장소 옆 "변경" 버튼. 다른 feature(내 장소 바꾸기)라 페이지가 넣어줍니다. */
	placeChanger?: ReactNode;
	onCreated: () => void;
};

/** 모임 글 등록 양식. 목적을 고르면 내 장소에서 가까운 공공시설을 추천합니다. */
export function PartyCreateForm({ header, placeChanger, onCreated }: PartyCreateFormProps) {
	const ids = useId();
	const { mutate, isPending } = useCreateParty(onCreated);
	const {
		register,
		control,
		handleSubmit,
		watch,
		setValue,
		getValues,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(partyCreateInputSchema),
		defaultValues: {
			title: "",
			description: "",
			facilityId: "",
			capacity: 4,
			tags: [],
			joinMode: "approval" as const,
			meetingPoint: "",
			...defaultSchedule(),
		},
	});

	const category = watch("category");
	const facilityId = watch("facilityId");
	const [sport, setSport] = useState<Sport>();
	const [facilitySort, setFacilitySort] = useState<FacilitySort>("distance");
	/** 사용자가 직접 누른 칩은 글을 고쳐도 바꾸지 않습니다. */
	const [touched, setTouched] = useState({ category: false, sport: false });
	const title = watch("title");
	const description = watch("description");
	const capacity = watch("capacity");
	const facilities = useFacilitiesQuery(category, {
		sport: category === "sports" ? sport : undefined,
		sort: facilitySort,
		// 모집 인원보다 작은 곳은 빼고 추천합니다.
		minCapacity: Number.isInteger(capacity) && capacity >= 2 ? capacity : undefined,
	});
	const minCapacity = Number.isInteger(capacity) && capacity >= 2 ? capacity : undefined;
	/** 검색으로 고른 시설. 추천 목록에 없어도 맨 위에 선택된 채로 보입니다. */
	const [picked, setPicked] = useState<Facility | null>(null);
	const options = [
		...(picked && !facilities.data?.some((f) => f.id === picked.id) ? [picked] : []),
		...(facilities.data ?? []),
	];
	const selectedFacility = options.find((f) => f.id === facilityId);
	const pick = (facility: Facility) => {
		setPicked(facility);
		setValue("facilityId", facility.id, { shouldValidate: true });
	};

	// 글("탁구칠 분…")에 맞춰 목적·종목 칩을 미리 켭니다. 맞는 낱말이 없으면 그대로 둡니다.
	useEffect(() => {
		const text = `${title} ${description}`;
		const guessedCategory = touched.category ? null : categoryFromText(text);
		if (guessedCategory && guessedCategory !== category) {
			setValue("category", guessedCategory, { shouldValidate: true });
			setSport(undefined);
		}
		const guessedSport = touched.sport ? null : sportFromText(text);
		if (guessedSport && (guessedCategory ?? category) === "sports") setSport(guessedSport);
	}, [title, description, touched, category, setValue]);

	const recommend = useMutation(
		orpc.facility.recommend.mutationOptions({
			onError: () =>
				toast.error("AI 추천을 불러오지 못했어요. 거리순 추천과 직접 검색은 그대로 쓸 수 있어요."),
		}),
	);
	const askAi = () => {
		if (!category) {
			toast("무엇을 함께 할지 먼저 골라주세요");
			return;
		}
		const { title, description } = getValues();
		recommend.mutate({
			category,
			sport: category === "sports" ? sport : undefined,
			title,
			description,
			capacity: minCapacity,
		});
	};
	const me = useMeQuery();

	// 목적을 바꾸면 가장 가까운 시설을 먼저 골라둡니다(검색으로 고른 시설은 그대로 둠).
	useEffect(() => {
		const list = facilities.data;
		if (list && facilityId !== picked?.id && !list.some((f) => f.id === facilityId)) {
			setValue("facilityId", list[0]?.id ?? "");
		}
	}, [facilities.data, facilityId, picked, setValue]);

	return (
		<form
			noValidate
			onSubmit={handleSubmit((input) => mutate(input))}
			className="flex h-full flex-col"
		>
			<div className="relative flex flex-1 flex-col gap-5 overflow-y-auto p-5">
				{header}

				<Field label="제목" htmlFor={`${ids}-title`} error={errors.title?.message}>
					<input
						id={`${ids}-title`}
						placeholder="같이 배드민턴 하실 고양시 분 모음~"
						aria-invalid={!!errors.title}
						className={fieldInputClass}
						{...register("title")}
					/>
				</Field>

				<Field label="무엇을 함께 하고 싶나요?" error={errors.category?.message}>
					<Controller
						control={control}
						name="category"
						render={({ field }) => (
							<div className="flex flex-wrap gap-[7px]">
								{categories.map(([value, label]) => {
									const selected = field.value === value;
									return (
										<Chip
											key={value}
											tone={selected ? "filled" : "ghost"}
											size="md"
											aria-pressed={selected}
											onClick={() => {
												field.onChange(value);
												setSport(undefined);
												setTouched((t) => ({ ...t, category: true }));
												recommend.reset();
											}}
										>
											{label}
										</Chip>
									);
								})}
							</div>
						)}
					/>
				</Field>

				{category === "sports" && (
					<fieldset className="-mt-2 flex min-w-0 gap-2 overflow-x-auto" aria-label="운동 종목">
						<Chip
							selected={!sport}
							onClick={() => {
								setSport(undefined);
								setTouched((t) => ({ ...t, sport: true }));
								recommend.reset();
							}}
						>
							전체 종목
						</Chip>
						{sports.map(([value, label]) => (
							<Chip
								key={value}
								selected={sport === value}
								onClick={() => {
									setSport(value);
									setTouched((t) => ({ ...t, sport: true }));
									recommend.reset();
								}}
							>
								{label}
							</Chip>
						))}
					</fieldset>
				)}

				<Field label="내 장소" hint="내 장소를 기준으로 가까운 시설을 추천해요.">
					<div className="flex items-center gap-3 rounded-[10px] bg-card p-[13px] text-sm leading-5">
						<span className="flex-1">{me.data?.place.name ?? " "}</span>
						{placeChanger}
					</div>
				</Field>

				<section className="flex flex-col gap-[9px]" aria-labelledby={`${ids}-facilities`}>
					<div className="flex items-center justify-between">
						<h2 id={`${ids}-facilities`} className="text-lg leading-[26px] font-bold">
							이 모임에 맞는 공공시설
						</h2>
						<SortMenu value={facilitySort} labels={facilitySortLabels} onChange={setFacilitySort} />
					</div>
					{!category && !picked ? (
						<p className="rounded-xl bg-card p-[13px] text-xs leading-[17px] text-muted-foreground">
							무엇을 함께 할지 고르면 가까운 시설을 추천해드려요.
						</p>
					) : category && facilities.isPending ? (
						Array.from({ length: 3 }, (_, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
							<Skeleton key={i} className="h-[67px] rounded-xl bg-card" />
						))
					) : (
						<fieldset className="flex flex-col gap-[9px]">
							<legend className="sr-only">모임할 시설</legend>
							{options.map((facility) => (
								<FacilityOption
									key={facility.id}
									name={`${ids}-facility`}
									facility={facility}
									selected={facility.id === facilityId}
									onSelect={() => setValue("facilityId", facility.id, { shouldValidate: true })}
								/>
							))}
						</fieldset>
					)}
					{category && errors.facilityId && <ErrorText>{errors.facilityId.message}</ErrorText>}
					{category && options.length === 0 && (
						<p className="rounded-xl bg-card p-[13px] text-xs leading-[17px] text-muted-foreground">
							조건에 맞는 시설이 근처에 없어요. 모집 인원이나 종목을 바꾸거나 직접 검색해보세요.
						</p>
					)}
					<div className="flex gap-2">
						<button
							type="button"
							className={cn(
								secondaryButtonClass,
								// 글과 목적이 채워지면 AI가 고를 거리가 생기니 눈에 띄게.
								category &&
									title.trim() &&
									!recommend.data &&
									"bg-brand/10 text-brand hover:bg-brand/15",
							)}
							disabled={recommend.isPending}
							onClick={askAi}
						>
							<img src={sparkleIcon} alt="" width={16} height={16} />
							{recommend.isPending ? "AI가 고르는 중…" : "AI 추천"}
						</button>
						<FacilitySearchDialog
							className={secondaryButtonClass}
							minCapacity={minCapacity}
							onPick={pick}
						>
							직접 검색하기
						</FacilitySearchDialog>
					</div>
					{recommend.data && (
						<AiPicks picks={recommend.data} selectedId={facilityId} onPick={pick} />
					)}
					{selectedFacility && <FacilityInfo facility={selectedFacility} />}
				</section>

				<div className="flex gap-3">
					<Field
						label="모임 시간"
						htmlFor={`${ids}-schedule`}
						error={errors.endsAt?.message ?? errors.startsAt?.message}
						className="min-w-0 flex-1"
					>
						<ScheduleField
							id={`${ids}-schedule`}
							startsAt={watch("startsAt")}
							endsAt={watch("endsAt")}
							invalid={!!errors.endsAt}
							onChange={({ startsAt, endsAt }) => {
								setValue("startsAt", startsAt);
								setValue("endsAt", endsAt, { shouldValidate: true });
							}}
						/>
					</Field>
					<Field
						label="모집 인원"
						htmlFor={`${ids}-capacity`}
						error={errors.capacity?.message}
						className="min-w-0 flex-1"
					>
						<div className={cn(fieldInputClass, "flex h-12 items-center border border-border")}>
							<input
								id={`${ids}-capacity`}
								type="number"
								inputMode="numeric"
								min={2}
								max={20}
								aria-invalid={!!errors.capacity}
								className="min-w-[1ch] bg-transparent outline-none [field-sizing:content] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
								{...register("capacity", { valueAsNumber: true })}
							/>
							<span>명</span>
						</div>
					</Field>
				</div>

				<Field label="태그" error={errors.tags?.message ?? errors.tags?.[0]?.message}>
					<Controller
						control={control}
						name="tags"
						render={({ field }) => <TagField value={field.value} onChange={field.onChange} />}
					/>
				</Field>

				<Field
					label="어떤 모임인지 알려주세요"
					htmlFor={`${ids}-description`}
					error={errors.description?.message}
				>
					<Textarea
						id={`${ids}-description`}
						placeholder={"처음이신 분도 환영해요! 가볍게 랠리하고\n시간 맞는 분들과 함께 즐겨요."}
						className="min-h-[68px] rounded-[10px] border-border bg-card px-[13px] py-[13px] text-sm leading-5 md:text-sm"
						{...register("description")}
					/>
				</Field>

				<Field label="참여 방식">
					<Controller
						control={control}
						name="joinMode"
						render={({ field }) => (
							<fieldset className="flex flex-col gap-2">
								<legend className="sr-only">참여 방식</legend>
								{joinModes.map(({ value, label, hint }) => (
									<label
										key={value}
										className="flex cursor-pointer flex-col gap-0.5 rounded-xl border border-transparent bg-card p-[13px] transition-colors has-checked:border-brand has-focus-visible:ring-2 has-focus-visible:ring-ring/50"
									>
										<input
											type="radio"
											name={`${ids}-join-mode`}
											value={value}
											checked={field.value === value}
											onChange={() => field.onChange(value)}
											className="sr-only"
										/>
										<span className="text-sm leading-5 font-bold">{label}</span>
										<span className="text-xs leading-[17px] text-muted-foreground">{hint}</span>
									</label>
								))}
							</fieldset>
						)}
					/>
				</Field>

				<Field
					label="만날 곳"
					htmlFor={`${ids}-meeting-point`}
					hint="참여가 확정된 이웃에게만 보여요."
					error={errors.meetingPoint?.message}
				>
					<input
						id={`${ids}-meeting-point`}
						placeholder="정문 앞 벤치"
						aria-invalid={!!errors.meetingPoint}
						className={fieldInputClass}
						{...register("meetingPoint")}
					/>
				</Field>
			</div>

			<div className="shrink-0 bg-card p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
				<Button type="submit" variant="brand" size="cta" disabled={isPending}>
					{isPending ? "올리는 중…" : "글 등록하기"}
				</Button>
			</div>
		</form>
	);
}

const joinModes = [
	{ value: "approval", label: "승인 후 참여", hint: "신청을 받고 내가 확정해요." },
	{ value: "instant", label: "바로 참여", hint: "자리가 남아 있으면 누구나 바로 들어와요." },
] as const;

const secondaryButtonClass =
	"flex h-[41px] flex-1 items-center justify-center gap-0.5 rounded-lg bg-card text-[13px] leading-[19px] font-medium transition-colors hover:bg-card/70";
