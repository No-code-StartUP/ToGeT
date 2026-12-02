import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

/** 내 프로필(닉네임). */
export function useMeQuery() {
	return useQuery(orpc.profile.me.queryOptions({ staleTime: Number.POSITIVE_INFINITY }));
}
