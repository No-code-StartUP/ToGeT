-- Demo rows for local development. Keep statements idempotent (INSERT OR IGNORE).
-- 시각은 UTC로 저장하고, 일정은 실행 시점의 한국 날짜(UTC+9)를 기준으로 잡습니다.
-- 그래서 홈 피드에 "오늘", "내일", "토요일" 같은 일정이 보입니다.
INSERT OR IGNORE INTO parties
	(id, title, category, host_name, place, starts_at, ends_at, member_count, capacity, tags, created_at)
VALUES
	('seed-badminton', '같이 배드민턴 하실 고양시 분 모음~', 'sports', '주말랠리', '구민체육관 배드민턴장',
		strftime('%Y-%m-%dT04:00:00.000Z', 'now', '+9 hours'),
		strftime('%Y-%m-%dT09:00:00.000Z', 'now', '+9 hours'),
		2, 4, '["배드민턴","초보 환영"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 minutes')),
	('seed-toeic', '도서관에서 같이 토익 공부해요', 'study', '토익D-30', '구립도서관 세미나실',
		strftime('%Y-%m-%dT05:00:00.000Z', 'now', '+9 hours', '+1 day'),
		strftime('%Y-%m-%dT08:00:00.000Z', 'now', '+9 hours', '+1 day'),
		2, 3, '["토익","꾸준히 함께"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-18 minutes')),
	('seed-jam', '주말에 가볍게 합주하실 분!', 'music', '동네기타', '청소년수련관 연습실',
		strftime('%Y-%m-%dT04:00:00.000Z', 'now', '+9 hours', 'weekday 6'),
		strftime('%Y-%m-%dT06:00:00.000Z', 'now', '+9 hours', 'weekday 6'),
		1, 4, '["합주","취미 모임"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-32 minutes')),
	('seed-book', '한 달에 한 권, 동네 독서 모임', 'culture', '책읽는밤', '시립도서관 북카페',
		strftime('%Y-%m-%dT10:00:00.000Z', 'now', '+9 hours', 'weekday 0'),
		strftime('%Y-%m-%dT12:00:00.000Z', 'now', '+9 hours', 'weekday 0'),
		3, 6, '["독서","대화 위주"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hours')),
	('seed-futsal', '평일 저녁 풋살 한 판 하실 분', 'sports', '골때리는이웃', '체육공원 풋살장',
		strftime('%Y-%m-%dT10:00:00.000Z', 'now', '+9 hours', '+2 days'),
		strftime('%Y-%m-%dT12:00:00.000Z', 'now', '+9 hours', '+2 days'),
		6, 10, '["풋살","경력 무관"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 hours'));
