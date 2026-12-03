import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/shared/api";

export function useRecordOverviewQuery() {
	return useQuery(orpc.record.overview.queryOptions());
}

/** 평가를 기다리는 끝난 모임(끝난 지 7일 안). */
export function usePendingFeedbackQuery() {
	return useQuery(orpc.feedback.pending.queryOptions());
}
