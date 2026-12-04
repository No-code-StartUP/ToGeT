import "@stackflow/plugin-basic-ui/index.css";
import "@/app/styles/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppProviders, SessionGate } from "@/app/providers";
import { Stack } from "@/app/stackflow";

const rootElement = document.getElementById("root");
if (!rootElement) {
	throw new Error("Root element #root not found in index.html");
}

// 홈 화면에 설치(PWA)할 수 있도록 서비스 워커를 등록합니다. 개발 중에는 Vite의
// 새로고침과 부딪히지 않게 배포 빌드에서만 등록합니다.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
	window.addEventListener("load", () => {
		navigator.serviceWorker.register("/sw.js");
	});
}

createRoot(rootElement).render(
	<StrictMode>
		<AppProviders>
			<SessionGate>
				<Stack />
			</SessionGate>
		</AppProviders>
	</StrictMode>,
);
