import type { Contract } from "@app/contract";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { supabase } from "./supabase";

// Same-origin in both dev (Vite proxies /api to the API dev server) and production
// (Vercel routes /api/* to the API function), so no base URL to configure.
const link = new RPCLink({
	url: `${window.location.origin}/api/rpc`,
	// 요청마다 지금 세션의 access token을 붙입니다(만료됐으면 supabase-js가 먼저 갱신).
	headers: async () => {
		const { data } = await supabase.auth.getSession();
		const token = data.session?.access_token;
		return token ? { Authorization: `Bearer ${token}` } : {};
	},
});

/** Typed API client — call procedures directly: `await client.health()`. */
export const client: ContractRouterClient<Contract> = createORPCClient(link);

/**
 * TanStack Query helpers for every procedure:
 * `useQuery(orpc.<domain>.list.queryOptions())`,
 * `useMutation(orpc.<domain>.create.mutationOptions())`,
 * `queryClient.setQueryData(orpc.<domain>.list.queryKey(), …)` for optimistic updates.
 * Invalidation after mutations is global (see `query-client.ts`).
 */
export const orpc = createTanstackQueryUtils(client);
