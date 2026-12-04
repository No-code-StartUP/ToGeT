// 홈 화면에 설치(PWA)할 수 있게 하는 최소 서비스 워커입니다.
// 데이터(/api)와 정적 파일은 건드리지 않고 늘 네트워크로 보냅니다. 화면 이동(문서 요청)만
// 오프라인일 때 마지막으로 받아 둔 첫 화면을 보여줘, 설치한 앱이 흰 화면으로 뜨지 않게 합니다.
const CACHE = "toget-shell-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	if (event.request.mode !== "navigate") return;
	event.respondWith(
		fetch(event.request)
			.then((res) => {
				const copy = res.clone();
				caches.open(CACHE).then((cache) => cache.put("/", copy));
				return res;
			})
			.catch(() => caches.match("/").then((cached) => cached ?? Response.error())),
	);
});
