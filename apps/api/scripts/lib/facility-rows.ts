// 전국공공시설개방정보표준데이터(data.go.kr 15013117)의 한 행을 facilities 행으로 바꿉니다.
// 순수 함수만 둡니다. 파일 읽기와 DB 쓰기는 scripts/import-facilities.ts가 합니다.
import type { PartyCategory } from "@app/contract";

/** 원본 엑셀의 칸 이름 그대로. */
export type RawFacilityRow = Record<
	| "개방시설명"
	| "개방장소명"
	| "개방시설유형구분"
	| "휴관일"
	| "평일운영시작시각"
	| "평일운영종료시각"
	| "주말운영시작시각"
	| "주말운영종료시각"
	| "유료사용여부"
	| "사용료"
	| "수용가능인원수"
	| "부대시설정보"
	| "신청방법구분"
	| "소재지도로명주소"
	| "소재지지번주소"
	| "관리기관명"
	| "사용안내전화번호"
	| "홈페이지주소"
	| "위도"
	| "경도"
	| "데이터기준일자"
	| "제공기관코드",
	string
>;

export type FacilityRow = {
	id: string;
	name: string;
	venue: string;
	type: string;
	categories: PartyCategory[];
	sido: string;
	sigungu: string;
	dong: string | null;
	address: string;
	lat: number;
	lng: number;
	closedDays: string | null;
	weekdayHours: string | null;
	weekendHours: string | null;
	isPaid: boolean;
	fee: string | null;
	capacity: number | null;
	amenities: string | null;
	applyMethod: string | null;
	phone: string | null;
	homepage: string | null;
	manager: string | null;
	dataDate: string | null;
};

/** 옛 이름·오타를 지금 쓰는 시도 이름으로. */
const SIDO_ALIASES: Record<string, string> = {
	강원도: "강원특별자치도",
	전라북도: "전북특별자치도",
	서울특별서: "서울특별시",
	서울시: "서울특별시",
	울산: "울산광역시",
	부산: "부산광역시",
	대구: "대구광역시",
	인천: "인천광역시",
	광주: "광주광역시",
	대전: "대전광역시",
	세종: "세종특별자치시",
	제주도: "제주특별자치도",
	경기: "경기도",
};

/** 원본 유형 이름의 오타. */
const TYPE_FIXES: Record<string, string> = { 배드맨턴장: "배드민턴장" };

/** 원본 유형만으로 정해지는 목적. 다목적 공간은 여러 목적에 넣습니다. */
const TYPE_CATEGORIES: Record<string, PartyCategory[]> = {
	회의실: ["study"],
	강의실: ["study"],
	소회의실: ["study"],
	강당: ["culture", "music"],
	대강당: ["culture", "music"],
	다목적실: ["study", "music", "culture"],
	전시실: ["culture"],
	캠핑장: ["culture"],
	공연장: ["music", "culture"],
	주민공유공간: ["study", "culture"],
	광장: ["culture"],
};
const SPORTS_TYPES = new Set([
	"축구장",
	"체육관",
	"다목적경기장",
	"다목적구장",
	"테니스장",
	"풋살경기장",
	"족구장",
	"야구장",
	"농구장",
	"배드민턴장",
	"배구장",
	"골프장",
	"게이트볼장",
	"파크골프장",
	"수영장",
	"헬스장",
	"탁구장",
	"볼링장",
	"씨름장",
]);

/** 이름·장소·부대시설에 들어간 낱말로 더하는 목적. 위에서부터 차례로 봅니다. */
const KEYWORDS: [PartyCategory, RegExp][] = [
	[
		"sports",
		/축구|풋살|족구|야구|농구|배구|배드민|테니스|골프|게이트볼|수영|헬스|피트니스|탁구|볼링|씨름|궁도|국궁|사격|체육|운동장|경기장|구장|암벽|클라이밍|레포츠|스포츠|트랙|스쿼시|하키|인라인|롤러|스케이트|승마|요가|필라테스|반다비|댄스|GX|에어로빅|줌바/,
	],
	[
		"music",
		/공연|연습실|연습공간|음악|밴드|합주|노래|악기|녹음|국악|피아노|오케스트라|합창|콘서트|뮤직/,
	],
	[
		"study",
		/회의|강의|세미나|스터디|독서|도서관|학습|교육장|교육실|동아리|공유공간|청년공간|청년센터|청년스테이션|컨퍼런스|북카페|열람|활동실|컴퓨터|공유오피스|코워킹/,
	],
	[
		"culture",
		/전시|강당|아트|갤러리|문화|공예|공방|미디어|영화|캠핑|(?<!체육)공원|정원|광장|체험|쿠킹|요리|극장|예술|박물관|미술|사진|복지관|문화원|회관|활동실|파티룸|라운지|놀터|놀이마당|야외마당/,
	],
];

const clean = (value: string | undefined) => {
	const v = (value ?? "").replace(/\s+/g, " ").trim();
	return v === "" ? null : v;
};

export function normalizeType(raw: string): string {
	return raw
		.split("+")
		.map((part) => part.trim())
		.map((part) => part.replace(/^기타\((.+)\)$/, "$1"))
		.map((part) => TYPE_FIXES[part] ?? part)
		.join("+");
}

/** 시설 하나가 어울리는 모임 목적들. 하나도 없으면 빈 배열(검색으로만 찾을 수 있음). */
export function classify(input: {
	type: string;
	name: string;
	venue: string;
	amenities?: string | null;
}): PartyCategory[] {
	const found = new Set<PartyCategory>();
	for (const part of input.type.split("+")) {
		if (SPORTS_TYPES.has(part)) found.add("sports");
		for (const category of TYPE_CATEGORIES[part] ?? []) found.add(category);
	}
	const text = `${input.name} ${input.venue} ${input.amenities ?? ""}`;
	for (const [category, pattern] of KEYWORDS) {
		if (pattern.test(text)) found.add(category);
	}
	const order: PartyCategory[] = ["sports", "study", "music", "culture"];
	return order.filter((c) => found.has(c));
}

/**
 * 주소에서 시도·시군구·동을 뽑습니다. 동은 지번 주소(…동 123)에서 찾고, 없으면
 * null입니다. 예: "경기도 고양시 덕양구 행신동 892" → 경기도 / 고양시 덕양구 / 행신동
 */
export function splitRegion(jibun: string | null, road: string | null) {
	const tokens = (jibun ?? road ?? "").split(" ").filter(Boolean);
	const [rawSido = "", ...rest] = tokens;
	const sido = SIDO_ALIASES[rawSido] ?? rawSido;
	const sigunguParts: string[] = [];
	let dong: string | null = null;
	for (const token of rest) {
		if (/[시군구]$/.test(token) && dong === null && sigunguParts.length < 2) {
			sigunguParts.push(token);
			continue;
		}
		if (jibun && /[동읍면가리]$/.test(token) && !/^\d/.test(token)) dong = token;
		break;
	}
	return { sido, sigungu: sigunguParts.join(" "), dong };
}

/** 대한민국 범위 밖이면 위도·경도가 뒤바뀐 것으로 보고 바로잡습니다. 그래도 밖이면 null. */
export function parseCoordinates(latText: string, lngText: string) {
	let lat = Number.parseFloat(latText);
	let lng = Number.parseFloat(lngText);
	if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
	if (lat > 100 && lng < 100) [lat, lng] = [lng, lat];
	const inKorea = lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132;
	return inKorea ? { lat, lng } : null;
}

const hours = (open: string, close: string) => {
	const o = clean(open);
	const c = clean(close);
	return o && c ? `${o}–${c}` : null;
};

/** 원본이 같은 공간을 두 번 실어도 id가 같도록, 기관·이름·주소로 만듭니다. */
async function stableId(parts: string[]) {
	const bytes = new TextEncoder().encode(parts.join("|"));
	const digest = new Uint8Array(await crypto.subtle.digest("SHA-1", bytes));
	return `fac_${Array.from(digest.slice(0, 10), (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** 원본 한 행 → facilities 행. 이름이나 좌표가 없으면 null(적재하지 않음). */
export async function toFacilityRow(raw: RawFacilityRow): Promise<FacilityRow | null> {
	const name = clean(raw.개방시설명);
	const coordinates = parseCoordinates(raw.위도, raw.경도);
	if (!name || !coordinates) return null;

	const venue = clean(raw.개방장소명) ?? name;
	const road = clean(raw.소재지도로명주소);
	const jibun = clean(raw.소재지지번주소);
	const type = normalizeType(clean(raw.개방시설유형구분) ?? "기타");
	const amenities = clean(raw.부대시설정보);
	const { sido, sigungu, dong } = splitRegion(jibun, road);
	const capacity = Number.parseInt(raw.수용가능인원수, 10);
	const address = road ?? jibun ?? "";

	return {
		id: await stableId([raw.제공기관코드, venue, name, address]),
		name,
		venue,
		type,
		categories: classify({ type, name, venue, amenities }),
		sido,
		sigungu,
		dong,
		address,
		...coordinates,
		closedDays: clean(raw.휴관일),
		weekdayHours: hours(raw.평일운영시작시각, raw.평일운영종료시각),
		weekendHours: hours(raw.주말운영시작시각, raw.주말운영종료시각),
		isPaid: raw.유료사용여부.trim().toUpperCase() === "Y",
		fee: clean(raw.사용료),
		capacity: Number.isFinite(capacity) && capacity > 0 ? capacity : null,
		amenities,
		applyMethod: clean(raw.신청방법구분),
		phone: clean(raw.사용안내전화번호),
		homepage: clean(raw.홈페이지주소),
		manager: clean(raw.관리기관명),
		dataDate: /^\d{4}-\d{2}-\d{2}$/.test(raw.데이터기준일자.trim())
			? raw.데이터기준일자.trim()
			: null,
	};
}
