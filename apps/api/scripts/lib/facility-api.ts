// data.go.kr "전국공공시설개방정보표준데이터"(15013117) Open API에서 시설 행을 받아옵니다.
// 응답 칸은 영문 이름이라, 엑셀 칸 이름(RawFacilityRow)으로 바꿔서 같은 정리 함수를 씁니다.
import type { RawFacilityRow } from "./facility-rows";

const ENDPOINT = "https://api.data.go.kr/openapi/tn_pubr_public_pblfclt_opn_info_api";
const PAGE_SIZE = 1000;

/** API 칸 이름 → 엑셀 칸 이름. data.go.kr의 이 API 명세 그대로입니다. */
const FIELD_NAMES = {
	openFcltyNm: "개방시설명",
	openLcNm: "개방장소명",
	openFcltyType: "개방시설유형구분",
	rstde: "휴관일",
	weekdayOperOpenHhmm: "평일운영시작시각",
	weekdayOperColseHhmm: "평일운영종료시각",
	wkendOperOpenHhmm: "주말운영시작시각",
	wkendOperCloseHhmm: "주말운영종료시각",
	pchrgUseYn: "유료사용여부",
	useStdrTime: "사용기준시간",
	rntfee: "사용료",
	aceptncPosblCo: "수용가능인원수",
	etcFclty: "부대시설정보",
	sbscrptnMthSe: "신청방법구분",
	rdnmadr: "소재지도로명주소",
	lnmadr: "소재지지번주소",
	institutionNm: "관리기관명",
	phoneNumber: "사용안내전화번호",
	homepageUrl: "홈페이지주소",
	latitude: "위도",
	longitude: "경도",
	referenceDate: "데이터기준일자",
	instt_code: "제공기관코드",
} as const satisfies Record<string, keyof RawFacilityRow>;

/** API 응답의 시설 한 건을 엑셀 행과 같은 모양으로 바꿉니다. 없는 칸은 빈 글자입니다. */
export function apiItemToRaw(item: Record<string, unknown>): RawFacilityRow {
	const row = {} as RawFacilityRow;
	for (const [apiName, columnName] of Object.entries(FIELD_NAMES)) {
		const value = item[apiName];
		row[columnName] = value === null || value === undefined ? "" : String(value).trim();
	}
	return row;
}

type ApiBody = {
	header?: { resultCode?: string; resultMsg?: string };
	body?: {
		items?: Record<string, unknown>[] | { item?: Record<string, unknown>[] };
		totalCount?: number | string;
	};
};
/** 실제 응답은 `{ header, body }`이고, 명세 예시는 `{ response: { header, body } }`라 둘 다 받습니다. */
type ApiPage = ApiBody & { response?: ApiBody };

/** 응답 한 쪽에서 시설 목록과 전체 건수를 꺼냅니다. 오류 응답이면 이유와 함께 throw합니다. */
export function readApiPage(json: unknown): { items: Record<string, unknown>[]; total: number } {
	const page = (json as ApiPage).response ?? (json as ApiPage);
	const code = page.header?.resultCode;
	if (code !== "00") {
		const reason =
			page.header?.resultMsg ?? JSON.stringify(json).slice(0, 200).replace(/\s+/g, " ");
		throw new Error(`공공데이터 API 오류(${code ?? "응답 형식 다름"}): ${reason}`);
	}
	const raw = page.body?.items;
	const items = Array.isArray(raw) ? raw : (raw?.item ?? []);
	return { items, total: Number(page.body?.totalCount ?? 0) };
}

/** 전체 시설을 1,000건씩 나눠 받습니다. */
export async function fetchFacilityRows(
	serviceKey: string,
	fetcher: typeof fetch = fetch,
): Promise<RawFacilityRow[]> {
	// data.go.kr는 인코딩된 키와 디코딩된 키를 둘 다 줍니다. 주소에 넣을 때 다시 인코딩하므로 디코딩한 값을 씁니다.
	const key = serviceKey.includes("%") ? decodeURIComponent(serviceKey) : serviceKey;
	const rows: RawFacilityRow[] = [];
	for (let pageNo = 1; ; pageNo++) {
		const url = new URL(ENDPOINT);
		url.searchParams.set("serviceKey", key);
		url.searchParams.set("pageNo", String(pageNo));
		url.searchParams.set("numOfRows", String(PAGE_SIZE));
		url.searchParams.set("type", "json");
		const res = await fetcher(url);
		const text = await res.text();
		let json: unknown;
		try {
			json = JSON.parse(text);
		} catch {
			throw new Error(`공공데이터 API 응답을 읽지 못했어요(${res.status}): ${text.slice(0, 200)}`);
		}
		const { items, total } = readApiPage(json);
		rows.push(...items.map(apiItemToRaw));
		if (items.length === 0 || rows.length >= total) return rows;
	}
}
