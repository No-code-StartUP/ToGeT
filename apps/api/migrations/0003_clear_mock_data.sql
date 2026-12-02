-- 시설을 공공데이터로 바꾸기 전에, 가짜 시설 10곳과 거기에 딸린 데모 데이터
-- (모임, 대화, 이용 기록, 흔적)를 비웁니다. 다음 마이그레이션이 시설 칸을 NOT NULL로
-- 더하기 때문입니다. 데모 데이터는 `bun run db:import-facilities && bun run db:seed`로
-- 실제 시설 기준으로 다시 넣습니다. 사용자(profiles)와 게시글은 그대로 둡니다.
TRUNCATE TABLE "facilities", "parties", "chat_rooms", "chat_messages", "visits", "reviews";
