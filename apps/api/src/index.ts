import { createApp } from "./app";
import { verifySupabaseToken } from "./auth";
import { connectDb } from "./db";

const app = createApp({
	connect: (env) => connectDb(env.DATABASE_URL),
	verifyToken: (token, env) => verifySupabaseToken(token, env.SUPABASE_URL),
});

// Workers runtime requires the app as the module's default export.
export default app;
