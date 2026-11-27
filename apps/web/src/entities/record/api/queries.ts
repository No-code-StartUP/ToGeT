import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

export function useRecordOverviewQuery() {
	return useQuery(orpc.record.overview.queryOptions());
}
