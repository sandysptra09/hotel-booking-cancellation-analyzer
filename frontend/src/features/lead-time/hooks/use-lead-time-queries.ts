"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { stripOutcomeFilter } from "@/lib/utils/filters";
import type { SharedFilters } from "@/types/api";

export function useLeadTimeDistributionQuery(
  filters: SharedFilters,
  bins: number
) {
  return useQuery({
    queryKey: ["distributions", "lead_time", filters, bins],
    queryFn: () => apiClient.getDistributions("lead_time", filters, bins),
  });
}

export function useMannWhitneyQuery(
  filters: SharedFilters,
  alternative: "two-sided" | "less" | "greater"
) {
  const safeFilters = stripOutcomeFilter(filters);
  return useQuery({
    queryKey: ["mann-whitney", safeFilters, alternative],
    queryFn: () => apiClient.getMannWhitney(safeFilters, alternative, 0.05),
  });
}
