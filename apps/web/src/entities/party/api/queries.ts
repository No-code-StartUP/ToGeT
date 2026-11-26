import type { PartyCategory } from "@app/contract";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

export function usePartiesQuery(category?: PartyCategory) {
	return useQuery(orpc.party.list.queryOptions({ input: { category } }));
}
