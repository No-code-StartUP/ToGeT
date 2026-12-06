// 전국공공시설개방정보표준데이터(data.go.kr 15013117)의 한 행을 facilities 행으로 바꿉니다.
// 순수 함수만 둡니다. 파일 읽기와 DB 쓰기는 scripts/import-facilities.ts가 합니다.
import { type PartyCategory, SPORT_RULES, type Sport } from "@app/contract";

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
	| "사용기준시간"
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
	category: PartyCategory | null;
	sport: Sport | null;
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
	feeUnitHours: number | null;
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

/** 모임 장소가 아닌 곳. 분류하지 않고 검색으로만 찾게 둡니다. */
const NOT_A_VENUE = /주차장|매점|식당|숙소|콘도|생활관|화장실|관광안내소|사무실|창고|대기실|분장실/;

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

/**
 * 공간 이름·유형에 들어간 낱말로 대표 분류를 정합니다. 위에서부터 처음 맞는 것 하나.
 * 강당·다목적실은 여러 쓰임이 가능하지만 "소모임·행사" 하나로 둡니다.
 */
const RULES: [PartyCategory, RegExp][] = [
	[
		"sports",
		/축구|풋살|족구|야구|농구|배구|배드민|테니스|골프|게이트볼|수영|헬스|피트니스|탁구|볼링|씨름|궁도|국궁|사격|체육관|체육센터|체육시설|운동장|경기장|구장|암벽|클라이밍|레포츠|스포츠|트랙|스쿼시|하키|인라인|롤러|스케이트|승마|요가|필라테스|댄스|GX|에어로빅|줌바|체력단련|운동기구|운동시설/,
	],
	// 연습 공간을 공연장보다 먼저 봅니다("공연예술연습공간"은 연습·합주).
	["practice", /연습실|연습공간|연습장|합주|밴드|음악|뮤직|노래|악기|피아노|국악|녹음|스튜디오/],
	["stage", /공연장|아트홀|극장|무대|오케스트라|합창|콘서트|공연/],
	["craft", /전시|갤러리|아트|미술|공예|공방|체험|쿠킹|요리|조리|미디어|영상|사진|박물관|목공/],
	// 방의 생김새를 뜻하는 말은 건물 성격(도서관·교육장)보다 먼저 봅니다.
	["gathering", /강당|대강|다목적|시청각|프로그램실|커뮤니티홀|홀(?![가-힣])/],
	[
		"study",
		/회의|강의|세미나|스터디|독서|열람|학습|교육장|교육실|동아리|컴퓨터|공유오피스|코워킹|청년|북카페|창업|도서관|소통방/,
	],
	["gathering", /활동실|파티룸|사랑방|라운지|놀터|문화의집|어울림터|주민공유공간|문화교실/],
	["outdoor", /캠핑|야영|공원|정원|광장|마당|숲|휴양림|잔디|물놀이|야외/],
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

/** 공간 이름에서 건물 이름을 뗍니다. 예: "OO체육공원 축구장" → "축구장" */
function spaceOnly(name: string, venue: string) {
	const stripped = venue && name !== venue ? name.split(venue).join(" ").trim() : name;
	return stripped || name;
}

const firstMatch = <T>(rules: [T, RegExp][], text: string) =>
	rules.find(([, pattern]) => pattern.test(text))?.[0] ?? null;

/**
 * 시설의 대표 모임 목적과 (운동이면) 종목. 모임 장소가 아니거나 알 수 없으면 null.
 * 공간 자체(이름에서 건물을 뗀 것 + 유형)로 먼저 보고, 모르면 건물 이름으로 봅니다.
 */
export function classify(input: { type: string; name: string; venue: string }): {
	category: PartyCategory | null;
	sport: Sport | null;
} {
	const space = spaceOnly(input.name, input.venue);
	const type = input.type.replaceAll("+", " ");
	if (NOT_A_VENUE.test(`${space} ${type}`)) return { category: null, sport: null };

	// 공간 이름 → 원본 유형 → 건물 이름 순서로, 처음 정해지는 것.
	const texts = [space, type, input.venue];
	const isSportsType = input.type.split("+").some((part) => SPORTS_TYPES.has(part));
	const category: PartyCategory | null = isSportsType
		? "sports"
		: (texts.map((text) => firstMatch(RULES, text)).find((c) => c !== null) ?? null);
	const sport =
		category === "sports"
			? (texts.map((text) => firstMatch(SPORT_RULES, text)).find((c) => c !== null) ?? "other")
			: null;
	return { category, sport };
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
		// 도로명 주소도 "○○시 호법면 동산로…"처럼 읍·면은 이름이 그대로 들어 있습니다.
		const unit = jibun ? /[동읍면가리]$/ : /[읍면]$/;
		if (unit.test(token) && !/^\d/.test(token)) dong = token;
		break;
	}
	// 지번 주소가 없으면 도로명 주소 끝의 참고 항목에서 동을 찾습니다:
	// "…매봉로 10 (매탄동)", "…중앙로 5 (영통동, ○○아파트)".
	if (!dong && road) {
		const hint = road.match(/\(([^,()]+?[동읍면가리])(?:,[^()]*)?\)\s*$/)?.[1]?.trim();
		if (hint && !/^\d/.test(hint)) dong = hint;
	}
	return { sido, sigungu: sigunguParts.join(" "), dong };
}

/** 홈페이지 주소를 열 수 있는 https 주소로. "www.go.kr"처럼 스킴이 없으면 붙이고, 이상하면 null. */
export function normalizeUrl(raw: string): string | null {
	const value = (raw ?? "").trim().replace(/\s+/g, "");
	if (!value || !value.includes(".")) return null;
	try {
		const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
		return url.hostname.includes(".") ? url.toString() : null;
	} catch {
		return null;
	}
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
	const feeUnitHours = Number.parseInt(raw.사용기준시간, 10);
	const address = road ?? jibun ?? "";

	return {
		id: await stableId([raw.제공기관코드, venue, name, address]),
		name,
		venue,
		type,
		...classify({ type, name, venue }),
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
		feeUnitHours: Number.isFinite(feeUnitHours) && feeUnitHours > 0 ? feeUnitHours : null,
		capacity: Number.isFinite(capacity) && capacity > 0 ? capacity : null,
		amenities,
		applyMethod: clean(raw.신청방법구분),
		phone: clean(raw.사용안내전화번호),
		homepage: normalizeUrl(raw.홈페이지주소),
		manager: clean(raw.관리기관명),
		dataDate: /^\d{4}-\d{2}-\d{2}$/.test(raw.데이터기준일자.trim())
			? raw.데이터기준일자.trim()
			: null,
	};
}
