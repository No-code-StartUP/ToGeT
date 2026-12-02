import { createRequestListener } from "./server";

// Vercel 함수 진입점(Build Output API, Node.js). `scripts/vercel-output.ts`가 이 파일을
// 하나로 묶어 .vercel/output/functions/api.func/index.mjs로 만듭니다. Vercel의 Node 함수는
// (req, res) 처리기를 default export로 받습니다.
export default createRequestListener();
