import { describe, expect, it } from "vitest";
import {
	classify,
	normalizeType,
	normalizeUrl,
	parseCoordinates,
	type RawFacilityRow,
	splitRegion,
	toFacilityRow,
} from "../scripts/lib/facility-rows";

const raw = (overrides: Partial<RawFacilityRow> = {}): RawFacilityRow => ({
	개방시설명: "행신도서관 동아리실",
	개방장소명: "행신도서관",
	개방시설유형구분: "회의실",
	휴관일: "매주 월요일",
	평일운영시작시각: "09:00",
	평일운영종료시각: "18:00",
	주말운영시작시각: "",
	주말운영종료시각: "",
	유료사용여부: "N",
	사용기준시간: "2",
	사용료: "",
	수용가능인원수: "12",
	부대시설정보: "책상+의자",
	신청방법구분: "인터넷",
	소재지도로명주소: "경기도 고양시 덕양구 행신로 1",
	소재지지번주소: "경기도 고양시 덕양구 행신동 892",
	관리기관명: "고양시",
	사용안내전화번호: "031-000-0000",
	홈페이지주소: "",
	위도: "37.6304",
	경도: "126.8378",
	데이터기준일자: "2026-10-22",
	제공기관코드: "3940000",
	...overrides,
});

describe("facility rows (공공데이터 정리)", () => {
	it("fixes type typos and unwraps 기타(…)", () => {
		expect(normalizeType("배드맨턴장")).toBe("배드민턴장");
		expect(normalizeType("기타(게이트볼장)")).toBe("게이트볼장");
		expect(normalizeType("회의실+강의실")).toBe("회의실+강의실");
	});

	it("gives one category, judging the room before its building", () => {
		const c = (type: string, name: string, venue: string) => classify({ type, name, venue });
		expect(c("테니스장", "체육공원 테니스장", "체육공원")).toEqual({
			category: "sports",
			sport: "tennis",
		});
		expect(c("기타", "고양장미란체육관 탁구장", "고양장미란체육관")).toEqual({
			category: "sports",
			sport: "table_tennis",
		});
		expect(c("회의실+강의실", "세미나실", "구청").category).toBe("study");
		expect(c("강당", "민방위교육장 강당", "민방위교육장").category).toBe("gathering");
		expect(c("회의실", "행정복지센터 다목적실", "행정복지센터").category).toBe("gathering");
		expect(c("기타", "음악연습실", "평생학습관").category).toBe("practice");
		expect(c("기타", "연습실 A", "부천공연예술연습공간").category).toBe("practice");
		expect(c("기타", "고양아람누리 새라새극장", "고양아람누리").category).toBe("stage");
		expect(c("전시실", "기획전시실", "시립박물관").category).toBe("craft");
		expect(c("캠핑장", "카라반캠핑장", "관광지").category).toBe("outdoor");
		expect(c("기타", "마을회관 야외운동기구", "마을회관")).toEqual({
			category: "sports",
			sport: "other",
		});
	});

	it("leaves non-venues uncategorized", () => {
		expect(classify({ type: "기타", name: "주차장", venue: "행정복지센터" })).toEqual({
			category: null,
			sport: null,
		});
		expect(classify({ type: "기타", name: "매점", venue: "갯벌랜드" }).category).toBeNull();
	});

	it("splits region and normalizes old 시도 names", () => {
		expect(splitRegion("경기도 고양시 덕양구 행신동 892", null)).toEqual({
			sido: "경기도",
			sigungu: "고양시 덕양구",
			dong: "행신동",
		});
		expect(splitRegion("서울특별서 마포구 성산동 1", null).sido).toBe("서울특별시");
		expect(splitRegion("강원도 춘천시 효자동 2", null).sido).toBe("강원특별자치도");
		expect(splitRegion(null, "대전광역시 대덕구 대덕대로 1579")).toEqual({
			sido: "대전광역시",
			sigungu: "대덕구",
			dong: null,
		});
	});

	it("takes the 동 from the road address note when there is no 지번 address", () => {
		expect(splitRegion(null, "경기도 수원시 영통구 매봉로 10 (매탄동)")).toEqual({
			sido: "경기도",
			sigungu: "수원시 영통구",
			dong: "매탄동",
		});
		expect(splitRegion(null, "경기도 수원시 영통구 중앙로 5 (영통동, 신나무실아파트)").dong).toBe(
			"영통동",
		);
		expect(splitRegion(null, "서울특별시 중구 세종대로 110 (2층)").dong).toBeNull();
		expect(splitRegion(null, "경기도 이천시 호법면 동산로395번길 139-38").dong).toBe("호법면");
	});

	it("turns homepage text into an openable https URL", () => {
		expect(normalizeUrl("www.dge.go.kr/dccs")).toBe("https://www.dge.go.kr/dccs");
		expect(normalizeUrl(" https://lll.daedeok.go.kr ")).toBe("https://lll.daedeok.go.kr/");
		expect(normalizeUrl("없음")).toBeNull();
		expect(normalizeUrl("")).toBeNull();
	});

	it("swaps reversed coordinates and drops ones outside Korea", () => {
		expect(parseCoordinates("126.8378", "37.6304")).toEqual({ lat: 37.6304, lng: 126.8378 });
		expect(parseCoordinates("0", "0")).toBeNull();
		expect(parseCoordinates("", "126")).toBeNull();
	});

	it("turns a raw row into a facility with a stable id", async () => {
		const row = await toFacilityRow(raw());
		expect(row).toMatchObject({
			name: "행신도서관 동아리실",
			venue: "행신도서관",
			category: "study",
			sport: null,
			dong: "행신동",
			weekdayHours: "09:00–18:00",
			weekendHours: null,
			isPaid: false,
			capacity: 12,
		});
		expect(row?.id).toBe((await toFacilityRow(raw({ 휴관일: "없음" })))?.id);
		expect(await toFacilityRow(raw({ 위도: "" }))).toBeNull();
	});
});
