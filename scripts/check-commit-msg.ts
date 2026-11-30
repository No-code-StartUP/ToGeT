// commit-msg 훅: 첫 줄이 Conventional Commits 형식(`type: 설명`)인지 확인합니다.
// lefthook의 여러 줄 셸 스크립트는 Windows에서 깨져서 Bun 스크립트로 둡니다.
const file = process.argv[2];
if (!file) {
	console.error("커밋 메시지 파일 경로가 필요합니다");
	process.exit(1);
}
const firstLine = (await Bun.file(file).text()).split(/\r?\n/, 1)[0] ?? "";
if (!/^[a-z]+(\([^)]*\))?!?: .+/.test(firstLine)) {
	console.error("커밋 메시지는 'type: 설명' 형식이어야 합니다 (예: feat: 로그인 화면 추가)");
	process.exit(1);
}
