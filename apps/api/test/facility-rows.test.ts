import { describe, expect, it } from "vitest";
import {
	classify,
	normalizeType,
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

	it("classifies by type and by words in the name", () => {
		expect(classify({ type: "테니스장", name: "테니스장", venue: "체육공원" })).toEqual(["sports"]);
		expect(classify({ type: "회의실+강의실", name: "세미나실", venue: "구청" })).toEqual(["study"]);
		expect(classify({ type: "다목적실", name: "다목적실", venue: "주민센터" })).toEqual([
			"study",
			"music",
			"culture",
		]);
		expect(classify({ type: "기타", name: "연습실 A", venue: "부천공연예술연습공간" })).toContain(
			"music",
		);
		expect(classify({ type: "기타", name: "주차장", venue: "행정복지센터" })).toEqual([]);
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
			categories: ["study"],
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
