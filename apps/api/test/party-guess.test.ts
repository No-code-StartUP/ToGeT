import { categoryFromText, sportFromText } from "@app/contract";
import { describe, expect, it } from "vitest";

describe("guessing a party's purpose from what people write", () => {
	it("finds the sport", () => {
		expect(sportFromText("탁구칠 수 있는 분 모읍니다")).toBe("table_tennis");
		expect(sportFromText("주말 족구 한 판")).toBe("jokgu");
		expect(sportFromText("같이 운동해요")).toBeNull();
	});

	it("finds the purpose, sports first", () => {
		expect(categoryFromText("탁구칠 수 있는 분 모읍니다")).toBe("sports");
		expect(categoryFromText("공원에서 배드민턴")).toBe("sports");
		expect(categoryFromText("토익 스터디 하실 분")).toBe("study");
		expect(categoryFromText("밴드 합주 멤버 구해요")).toBe("practice");
		expect(categoryFromText("동네 연극 공연 보러 가요")).toBe("stage");
		expect(categoryFromText("뜨개질 같이 해요")).toBe("craft");
		expect(categoryFromText("저녁 산책 메이트")).toBe("outdoor");
		expect(categoryFromText("보드게임 하실 분")).toBe("gathering");
		expect(categoryFromText("안녕하세요")).toBeNull();
	});
});
