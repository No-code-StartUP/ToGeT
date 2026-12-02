/**
 * 앱이 AI에 바라는 것: 프롬프트와 JSON 스키마를 주면 그 모양의 JSON을 돌려주는 것.
 * 운영은 Gemini(`geminiClient`), 테스트는 가짜를 넣습니다(`test/client.ts`).
 */
export type AiClient = {
	generateJson: (prompt: string, schema: Record<string, unknown>) => Promise<unknown>;
};

/**
 * 후보 12곳 중 고르는 일이라 Lite로 충분합니다. 2026-12 무료 키로 잰 응답 시간이
 * 3.8-flash는 12~42초, 3.5-flash-lite는 1~2초였습니다. 바꾸면 `facility.recommend`를 다시 확인하세요.
 */
const GEMINI_MODEL = "gemini-3.5-flash-lite";
/** Vercel 함수 한도(maxDuration 30초, scripts/vercel-output.ts) 안에서 끝나게. */
const TIMEOUT_MS = 25_000;

export class AiUnavailableError extends Error {}

/** Gemini의 구조화 출력(responseSchema)으로 JSON을 받습니다. 키가 없거나 실패하면 AiUnavailableError. */
export function geminiClient(apiKey: string | undefined): AiClient {
	return {
		async generateJson(prompt, schema) {
			if (!apiKey) throw new AiUnavailableError("GEMINI_API_KEY is not set");
			let response: Response;
			try {
				response = await fetch(
					`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
					{
						method: "POST",
						headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
						body: JSON.stringify({
							contents: [{ role: "user", parts: [{ text: prompt }] }],
							generationConfig: {
								responseMimeType: "application/json",
								responseSchema: schema,
								// 후보 중 고르기라 깊게 생각할 필요가 없습니다.
								thinkingConfig: { thinkingLevel: "low" },
							},
						}),
						signal: AbortSignal.timeout(TIMEOUT_MS),
					},
				);
			} catch (error) {
				throw new AiUnavailableError(`Gemini request failed: ${String(error)}`);
			}
			if (!response.ok) {
				throw new AiUnavailableError(
					`Gemini ${response.status}: ${(await response.text()).slice(0, 200)}`,
				);
			}
			const body = (await response.json()) as {
				candidates?: { content?: { parts?: { text?: string }[] } }[];
			};
			const text = body.candidates?.[0]?.content?.parts?.[0]?.text;
			if (!text) throw new AiUnavailableError("Gemini returned no text");
			try {
				return JSON.parse(text);
			} catch {
				throw new AiUnavailableError("Gemini returned invalid JSON");
			}
		},
	};
}
