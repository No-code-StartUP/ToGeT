import { ExternalLink, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { PhotoThumb } from "@/shared/ui";
import type { Facility } from "../model/types";

/**
 * 시설 하나의 이용 정보와 예약·안내 링크, 전화 버튼. 예약은 기관 페이지에서 직접
 * 해야 해서, 링크는 대부분 기관 예약 시스템이나 홈페이지 첫 화면으로 갑니다.
 */
export function FacilityInfo({ facility }: { facility: Facility }) {
	const hours = [
		facility.weekdayHours && `평일 ${facility.weekdayHours}`,
		facility.weekendHours && `주말 ${facility.weekendHours}`,
	]
		.filter(Boolean)
		.join(" · ");

	return (
		<section
			className="flex flex-col gap-3 rounded-2xl bg-card p-4"
			aria-label={`${facility.name} 이용 정보`}
		>
			{facility.photoUrl && (
				<figure className="flex flex-col gap-1">
					<PhotoThumb
						// 검색 썸네일은 150px이라, 크게 보여줄 때는 같은 주소의 400px 판을 씁니다.
						src={facility.photoUrl.replace("type=b150", "type=b400")}
						alt={facility.venue}
						className="h-40 w-full rounded-xl"
					/>
					{facility.photoSource && (
						<figcaption className="text-[11px] leading-[15px] text-muted-foreground">
							<a href={facility.photoSource} target="_blank" rel="noopener noreferrer">
								사진 출처
							</a>
						</figcaption>
					)}
				</figure>
			)}
			<div className="flex flex-col gap-1">
				<h3 className="text-base leading-[22px] font-bold">{facility.name}</h3>
				<p className="text-xs leading-[17px] text-muted-foreground">
					{facility.address} · {facility.access}
				</p>
				{!facility.active && (
					<p className="text-xs leading-[17px] text-destructive">
						최신 공공데이터에 없는 시설이에요. 운영 여부를 기관에 먼저 확인해 주세요.
					</p>
				)}
			</div>

			<dl className="flex flex-col gap-1.5 text-[13px] leading-[18px]">
				<Row label="운영 시간">{hours || "정보 없음"}</Row>
				{facility.closedDays && <Row label="쉬는 날">{facility.closedDays}</Row>}
				<Row label="요금">{facility.feeText}</Row>
				<Row label="최대 인원">{facility.capacity ? `${facility.capacity}명` : "정보 없음"}</Row>
				{facility.applyMethod && (
					<Row label="신청 방법">{facility.applyMethod.replaceAll("+", ", ")}</Row>
				)}
				{facility.amenities && (
					<Row label="부대시설">{facility.amenities.replaceAll("+", ", ")}</Row>
				)}
				{facility.manager && <Row label="관리 기관">{facility.manager}</Row>}
			</dl>

			{(facility.homepage || facility.phone) && (
				<div className="flex gap-2">
					{facility.homepage && (
						<a
							href={facility.homepage}
							target="_blank"
							rel="noopener noreferrer"
							className="flex h-[41px] flex-1 items-center justify-center gap-1 rounded-lg bg-secondary text-[13px] leading-[19px] font-medium"
						>
							<ExternalLink className="size-4" strokeWidth={1.8} aria-hidden />
							예약·안내 페이지
						</a>
					)}
					{facility.phone && (
						<a
							href={`tel:${facility.phone.replace(/[^\d+]/g, "")}`}
							className="flex h-[41px] flex-1 items-center justify-center gap-1 rounded-lg bg-secondary text-[13px] leading-[19px] font-medium"
						>
							<Phone className="size-4" strokeWidth={1.8} aria-hidden />
							{facility.phone}
						</a>
					)}
				</div>
			)}
			<p className="text-[11px] leading-[15px] text-muted-foreground">
				예약은 기관 페이지나 전화로 직접 해야 해요. 정보는 공공데이터 기준이라 바뀌었을 수 있어요.
			</p>
		</section>
	);
}

function Row({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex gap-3">
			<dt className="w-[62px] shrink-0 text-muted-foreground">{label}</dt>
			<dd className="min-w-0 flex-1 break-keep">{children}</dd>
		</div>
	);
}
