import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react(), tailwindcss()],
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"),
		},
	},
	server: {
		port: 3000,
		// apps/api dev server (src/dev.ts) runs on 8787; same-origin /api in dev and prod.
		proxy: {
			"/api": "http://localhost:8787",
		},
	},
});
