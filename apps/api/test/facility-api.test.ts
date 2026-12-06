import { describe, expect, it } from "vitest";
import { apiItemToRaw, fetchFacilityRows, readApiPage } from "../scripts/lib/facility-api";
import { toFacilityRow } from "../scripts/lib/facility-rows";

const item = {
	openFcltyNm: "행신도서관 동아리실",
	openLcNm: "행신도서관",
	openFcltyType: "회의실",
	rstde: "매주 월요일",
	weekdayOperOpenHhmm: "09:00",
	weekdayOperColseHhmm: "18:00",
	wkendOperOpenHhmm: "",
	wkendOperCloseHhmm: "",
	pchrgUseYn: "N",
	useStdrTime: "",
	rntfee: "0",
	aceptncPosblCo: 8,
	etcFclty: "",
	sbscrptnMthSe: "전화",
	rdnmadr: "경기도 고양시 덕양구 행신로 1 (행신동)",
	lnmadr: "",
	institutionNm: "고양시",
	phoneNumber: "031-000-0000",
	homepageUrl: "",
	latitude: "37.61",
	longitude: "126.83",
	referenceDate: "2026-11-30",
	insttCode: "3940000",
};

const page = (items: unknown[], total: number) => ({
	response: {
		header: { resultCode: "00", resultMsg: "NORMAL SERVICE." },
		body: { items, totalCount: total },
	},
});

describe("공공데이터 Open API", () => {
	it("maps API fields to the same row the Excel import produces", async () => {
		const raw = apiItemToRaw(item);
		expect(raw.개방시설명).toBe("행신도서관 동아리실");
		expect(raw.수용가능인원수).toBe("8");
		expect(raw.소재지지번주소).toBe("");
		// 기관 코드는 시설 id의 일부라, 비면 같은 시설이 다른 시설로 다시 들어갑니다.
		expect(raw.제공기관코드).toBe("3940000");

		const row = await toFacilityRow(raw);
		expect(row).toMatchObject({
			name: "행신도서관 동아리실",
			sigungu: "고양시 덕양구",
			dong: "행신동",
			capacity: 8,
		});
	});

	it("accepts items as a list or wrapped in item, and reports API errors", () => {
		expect(readApiPage(page([item], 1)).items).toHaveLength(1);
		// 실제 응답은 response로 감싸지 않고 header·body가 바로 옵니다.
		expect(
			readApiPage({
				header: { resultCode: "00" },
				body: { items: { item: [item] }, totalCount: 7 },
			}).total,
		).toBe(7);
		expect(
			readApiPage({ response: { header: { resultCode: "00" }, body: { items: { item: [item] } } } })
				.items,
		).toHaveLength(1);
		expect(() =>
			readApiPage({
				response: {
					header: { resultCode: "30", resultMsg: "SERVICE_KEY_IS_NOT_REGISTERED_ERROR" },
				},
			}),
		).toThrow(/SERVICE_KEY_IS_NOT_REGISTERED_ERROR/);
	});

	it("pages through until it has every row, with a decoded key", async () => {
		const urls: URL[] = [];
		const fakeFetch = (async (input: URL) => {
			urls.push(input);
			const pageNo = Number(input.searchParams.get("pageNo"));
			const items =
				pageNo <= 2 ? Array.from({ length: pageNo === 1 ? 1000 : 500 }, () => item) : [];
			return new Response(JSON.stringify(page(items, 1500)));
		}) as typeof fetch;

		const rows = await fetchFacilityRows("abc%2Bdef%3D%3D", fakeFetch);
		expect(rows).toHaveLength(1500);
		expect(urls).toHaveLength(2);
		expect(urls[0]?.searchParams.get("serviceKey")).toBe("abc+def==");
		expect(urls[0]?.searchParams.get("type")).toBe("json");
	});
});
