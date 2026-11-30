import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// `db:generate` turns src/db/schema.ts into SQL under migrations/.
// `db:migrate` applies them to Supabase through the session pooler
// (DIRECT_DATABASE_URL in .dev.vars).
if (existsSync(".dev.vars")) process.loadEnvFile(".dev.vars");

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/db/schema.ts",
	out: "./migrations",
	// auth.users and the rest of Supabase's own schemas are not ours to migrate.
	schemaFilter: ["public"],
	entities: { roles: { provider: "supabase" } },
	dbCredentials: { url: process.env.DIRECT_DATABASE_URL ?? "" },
});
