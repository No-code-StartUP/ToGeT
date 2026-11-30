-- 모임 목적을 공공시설 데이터에 맞춘 6개로 바꿨습니다(운동/스터디·회의/소모임·행사/
-- 공연·연습/취미·공방/야외·캠핑). 이미 있는 모임의 옛 값을 새 값으로 옮깁니다.
-- 시설의 분류(category, sport)는 `bun run db:import-facilities`가 다시 채웁니다.
UPDATE "parties" SET "category" = CASE "category"
	WHEN 'music' THEN 'stage'
	WHEN 'culture' THEN 'gathering'
	ELSE "category"
END;
