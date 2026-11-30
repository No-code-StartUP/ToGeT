import { defineConfig } from "vitest/config";

// Tests run in Node against an in-memory Postgres (PGlite, see test/client.ts)
// with the same migrations as Supabase.
export default defineConfig({
	test: {
		environment: "node",
		testTimeout: 20_000,
		hookTimeout: 60_000,
	},
});
