import { partyCreateInputSchema } from "@app/contract";
import { zodResolver } from "@hookform/resolvers/zod";
import { type ReactNode, useEffect, useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { FacilityOption, useFacilitiesQuery } from "@/entities/facility";
import { type PartyCategory, partyCategoryLabels } from "@/entities/party";
import { cn } from "@/shared/lib";
import { Chip, Skeleton, SortLabel, sparkleIcon, Textarea } from "@/shared/ui";
import { defaultSchedule } from "../model/schedule";
import { useCreateParty } from "../model/use-create-party";
import { ScheduleField } from "./schedule-field";
import { TagField } from "./tag-field";

const categories = Object.entries(partyCategoryLabels) as [PartyCategory, string][];

/** 아직 내 장소를 바꿀 수 없어서 고정입니다. */
const MY_PLACE = "고양시 덕양구 행신동";

const comingSoon = () => toast("곧 쓸 수 있어요");

type PartyCreateFormProps = {
	/** 스크롤 영역 맨 위에 그릴 화면 제목. */
	header: ReactNode;
	onCreated: () => void;
};

/** 모임 글 등록 양식. 목적을 고르면 내 장소에서 가까운 공공시설을 추천합니다. */
export function PartyCreateForm({ header, onCreated }: PartyCreateFormProps) {
	const ids = useId();
	const { mutate, isPending } = useCreateParty(onCreated);
	const {
		register,
		control,
		handleSubmit,
		watch,
		setValue,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(partyCreateInputSchema),
		defaultValues: {
			title: "",
			description: "",
			facilityId: "",
			capacity: 4,
			tags: [],
			...defaultSchedule(),
		},
	});

	const category = watch("category");
	const facilityId = watch("facilityId");
	const facilities = useFacilitiesQuery(category);

	// 목적을 바꾸면 가장 가까운 시설을 먼저 골라둡니다.
	useEffect(() => {
		const list = facilities.data;
		if (list && !list.some((f) => f.id === facilityId)) {
			setValue("facilityId", list[0]?.id ?? "");
		}
	}, [facilities.data, facilityId, setValue]);

	return (
		<form
			noValidate
			onSubmit={handleSubmit((input) => mutate(input))}
			className="flex h-full flex-col"
		>
			<div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
				{header}

				<Field label="제목" htmlFor={`${ids}-title`} error={errors.title?.message}>
					<input
						id={`${ids}-title`}
						placeholder="같이 배드민턴 하실 고양시 분 모음~"
						aria-invalid={!!errors.title}
						className={fieldClass}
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
											onClick={() => field.onChange(value)}
										>
											{label}
										</Chip>
									);
								})}
							</div>
						)}
					/>
				</Field>

				<Field label="내 장소" hint="내 장소를 기준으로 가까운 시설을 추천해요.">
					<div className="flex items-center gap-3 rounded-[10px] bg-card p-[13px] text-sm leading-5">
						<span className="flex-1">{MY_PLACE}</span>
						<button
							type="button"
							className="text-[13px] font-medium text-black"
							onClick={comingSoon}
						>
							변경
						</button>
					</div>
				</Field>

				<section className="flex flex-col gap-[9px]" aria-labelledby={`${ids}-facilities`}>
					<div className="flex items-center justify-between">
						<h2 id={`${ids}-facilities`} className="text-lg leading-[26px] font-bold">
							이 모임에 맞는 공공시설
						</h2>
						<SortLabel />
					</div>
					{!category ? (
						<p className="rounded-xl bg-card p-[13px] text-xs leading-[17px] text-muted-foreground">
							무엇을 함께 할지 고르면 가까운 시설을 추천해드려요.
						</p>
					) : facilities.isPending ? (
						Array.from({ length: 3 }, (_, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
							<Skeleton key={i} className="h-[67px] rounded-xl bg-card" />
						))
					) : (
						<fieldset className="flex flex-col gap-[9px]">
							<legend className="sr-only">모임할 시설</legend>
							{facilities.data?.map((facility) => (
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
					<div className="flex gap-2">
						<button type="button" className={secondaryButtonClass} onClick={comingSoon}>
							<img src={sparkleIcon} alt="" width={16} height={16} />
							AI 추천
						</button>
						<button type="button" className={secondaryButtonClass} onClick={comingSoon}>
							직접 검색하기
						</button>
					</div>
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
						<div className={cn(fieldClass, "flex h-12 items-center border border-border")}>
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
			</div>

			<div className="shrink-0 bg-card p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
				<button
					type="submit"
					disabled={isPending}
					className="h-[51px] w-full rounded-xl bg-brand text-base leading-[23px] font-bold text-brand-foreground transition-opacity disabled:opacity-60"
				>
					{isPending ? "올리는 중…" : "글 등록하기"}
				</button>
			</div>
		</form>
	);
}

const fieldClass =
	"w-full rounded-[10px] bg-card px-[13px] py-[13px] text-sm leading-5 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:ring-2 aria-invalid:ring-destructive/40";

const secondaryButtonClass =
	"flex h-[41px] flex-1 items-center justify-center gap-0.5 rounded-lg bg-card text-[13px] leading-[19px] font-medium transition-colors hover:bg-card/70";

function Field({
	label,
	htmlFor,
	hint,
	error,
	className,
	children,
}: {
	label: string;
	htmlFor?: string;
	hint?: string;
	error?: string;
	className?: string;
	children: ReactNode;
}) {
	const Label = htmlFor ? "label" : "span";
	return (
		<div className={cn("flex flex-col gap-2", className)}>
			<Label htmlFor={htmlFor} className="text-sm leading-5 font-bold">
				{label}
			</Label>
			{children}
			{error ? (
				<ErrorText>{error}</ErrorText>
			) : (
				hint && <p className="text-xs leading-[17px] text-muted-foreground">{hint}</p>
			)}
		</div>
	);
}

function ErrorText({ children }: { children: ReactNode }) {
	return <p className="text-xs leading-[17px] text-destructive">{children}</p>;
}
