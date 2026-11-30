-- Demo rows for local development. Safe to re-run: INSERT OR IGNORE, or an upsert for
-- parties so their dates stay relative to today.
-- 시각은 UTC로 저장하고, 일정은 실행 시점의 한국 날짜(UTC+9)를 기준으로 잡습니다.
-- 그래서 홈 피드에 "오늘", "내일", "토요일" 같은 일정이 보입니다.

-- 내 장소(고양시 덕양구 행신동)에서 가까운 순서가 rank입니다.
INSERT OR IGNORE INTO facilities (id, name, category, area, access, feature, rank) VALUES
	('fac-badminton', '구민체육관 배드민턴장', 'sports', '행신동', '도보 6분', '배드민턴 코트', 1),
	('fac-gym', '행신 공공체육관', 'sports', '행신동', '도보 12분', '실내 코트', 2),
	('fac-sports-center', '덕양 국민체육센터', 'sports', '행신동 주변', '대중교통 15분', NULL, 3),
	('fac-futsal', '체육공원 풋살장', 'sports', '행신동 주변', '대중교통 20분', '인조잔디 구장', 4),
	('fac-seminar', '구립도서관 세미나실', 'study', '행신동', '도보 8분', '6인 세미나실', 1),
	('fac-study-room', '행신동 행정복지센터 공유공간', 'study', '행신동', '도보 10분', '스터디룸', 2),
	('fac-practice', '청소년수련관 연습실', 'music', '행신동', '도보 9분', '합주실', 1),
	('fac-culture-hall', '덕양 문화의집 음악실', 'music', '행신동 주변', '대중교통 14분', '피아노 구비', 2),
	('fac-book-cafe', '시립도서관 북카페', 'culture', '행신동', '도보 11분', '모임 테이블', 1),
	('fac-art-room', '주민자치센터 공예실', 'culture', '행신동 주변', '대중교통 12분', '작업 테이블', 2);

INSERT INTO parties
	(id, title, category, host_name, facility_id, place, description, starts_at, ends_at, member_count, capacity, tags, created_at)
VALUES
	('seed-badminton', '같이 배드민턴 하실 고양시 분 모음~', 'sports', '주말랠리', 'fac-badminton', '구민체육관 배드민턴장',
		'처음이신 분도 환영해요! 가볍게 랠리하고 시간 맞는 분들과 함께 즐겨요. 라켓은 챙겨주세요.',
		strftime('%Y-%m-%dT04:00:00.000Z', 'now', '+9 hours'),
		strftime('%Y-%m-%dT09:00:00.000Z', 'now', '+9 hours'),
		2, 4, '["배드민턴","초보 환영"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 minutes')),
	('seed-toeic', '도서관에서 같이 토익 공부해요', 'study', '토익D-30', 'fac-seminar', '구립도서관 세미나실',
		'한 달 동안 같은 시간에 모여서 공부해요.',
		strftime('%Y-%m-%dT05:00:00.000Z', 'now', '+9 hours', '+1 day'),
		strftime('%Y-%m-%dT08:00:00.000Z', 'now', '+9 hours', '+1 day'),
		2, 3, '["토익","꾸준히 함께"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-18 minutes')),
	('seed-jam', '주말에 가볍게 합주하실 분!', 'music', '동네기타', 'fac-practice', '청소년수련관 연습실',
		'아는 곡 몇 개 맞춰보고 가볍게 즐겨요.',
		strftime('%Y-%m-%dT04:00:00.000Z', 'now', '+9 hours', 'weekday 6'),
		strftime('%Y-%m-%dT06:00:00.000Z', 'now', '+9 hours', 'weekday 6'),
		1, 4, '["합주","취미 모임"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-32 minutes')),
	('seed-book', '한 달에 한 권, 동네 독서 모임', 'culture', '책읽는밤', 'fac-book-cafe', '시립도서관 북카페',
		'이번 달 책을 읽고 이야기 나눠요.',
		strftime('%Y-%m-%dT10:00:00.000Z', 'now', '+9 hours', 'weekday 0'),
		strftime('%Y-%m-%dT12:00:00.000Z', 'now', '+9 hours', 'weekday 0'),
		3, 6, '["독서","대화 위주"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hours')),
	('seed-futsal', '평일 저녁 풋살 한 판 하실 분', 'sports', '골때리는이웃', 'fac-futsal', '체육공원 풋살장',
		'경력 상관없이 즐겁게 뛰어요.',
		strftime('%Y-%m-%dT10:00:00.000Z', 'now', '+9 hours', '+2 days'),
		strftime('%Y-%m-%dT12:00:00.000Z', 'now', '+9 hours', '+2 days'),
		6, 10, '["풋살","경력 무관"]', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 hours'))
-- 다시 넣으면 일정과 올린 시각도 오늘 기준으로 새로 맞춥니다.
ON CONFLICT (id) DO UPDATE SET
	facility_id = excluded.facility_id,
	description = excluded.description,
	starts_at = excluded.starts_at,
	ends_at = excluded.ends_at,
	created_at = excluded.created_at;

INSERT OR IGNORE INTO posts (id, category, title, body, author_name, like_count, comment_count, created_at) VALUES
	('seed-post-tip', 'tip', '배드민턴장 처음 갈 때 챙기면 좋은 것', '라켓이랑 실내 운동화, 셔틀콕까지 챙겨가요.', '주말랠리', 24, 8,
		strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-10 minutes')),
	('seed-post-chat', 'chat', '운동 끝나고 나면 왜 이렇게 배고플까요', '체육관만 다녀오면 밥을 두 공기 먹게 돼요 ㅋㅋ', '동네산책', 18, 12,
		strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-25 minutes')),
	('seed-post-question', 'question', '도서관 세미나실, 혼자 예약해도 되나요?', '다음 주 스터디 장소를 알아보고 있어요.', '공부하는이웃', 5, 6,
		strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-42 minutes')),
	('seed-post-review', 'review', '청소년수련관 연습실 다녀왔어요', '앰프 상태가 좋고 방음도 잘 돼요. 주말 오전이 한산해요.', '동네기타', 11, 3,
		strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 hours'));

INSERT OR IGNORE INTO visits (id, facility_id, visited_on, note, companion_count) VALUES
	('seed-visit-1', 'fac-badminton', '2026-10-25', '셔틀러님과 단식', 1),
	('seed-visit-2', 'fac-seminar', '2026-11-02', '토익D-30님 외 1명', 2);

INSERT OR IGNORE INTO reviews (id, facility_id, body, created_at) VALUES
	('seed-review-1', 'fac-seminar', '오전에는 자리가 넉넉해요. 콘센트는 창가 쪽에 있어요.', '2026-11-02T09:00:00.000Z');

-- 배드민턴 모임장과 나눈 대화. 시드를 넣기 조금 전에 주고받은 것으로 넣어서,
-- 새로 보내는 메시지가 항상 그 아래에 붙습니다.
INSERT OR IGNORE INTO chat_rooms (id, party_id, partner_name, partner_intro, appointment_at, appointment_spot) VALUES
	('seed-room-badminton', 'seed-badminton', '주말랠리', '함께 배드민턴을 치는 이웃',
		strftime('%Y-%m-%dT10:00:00.000Z', 'now', '+9 hours'), '체육관 입구');

INSERT OR IGNORE INTO chat_messages (id, room_id, sender, body, sent_at) VALUES
	('seed-msg-1', 'seed-room-badminton', 'partner', '안녕하세요! 오늘 저녁에 같이 배드민턴 치기로 한 주말랠리예요.',
		strftime('%Y-%m-%dT%H:%M:00.000Z', 'now', '-4 minutes')),
	('seed-msg-2', 'seed-room-badminton', 'me', '안녕하세요! 반가워요. 7시에 체육관 입구에서 뵐까요?',
		strftime('%Y-%m-%dT%H:%M:00.000Z', 'now', '-3 minutes')),
	('seed-msg-3', 'seed-room-badminton', 'partner', '좋아요! 라켓은 제가 하나 더 가져갈게요. 편한 운동화만 신고 오세요.',
		strftime('%Y-%m-%dT%H:%M:00.000Z', 'now', '-2 minutes')),
	('seed-msg-4', 'seed-room-badminton', 'me', '감사해요! 이따 뵐게요.',
		strftime('%Y-%m-%dT%H:%M:30.000Z', 'now', '-2 minutes'));
