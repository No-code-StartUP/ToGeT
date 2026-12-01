import { createServer } from "node:http";
import { createRequestListener } from "./server";

// 로컬 개발 서버(:8787). 웹(Vite :3000)이 /api를 여기로 넘깁니다.
const port = Number(process.env.PORT ?? 8787);
createServer(createRequestListener()).listen(port, () => {
	console.log(`API ready on http://localhost:${port}`);
});
