"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { stripOutcomeFilter } from "@/lib/utils/filters";
import type { SharedFilters } from "@/types/api";

export function useProbabilityQuery(
  filters: SharedFilters,
  groupBy: string,
  confidenceLevel: number
) {
  const safeFilters = stripOutcomeFilter(filters);
  return useQuery({
    queryKey: ["probability", safeFilters, groupBy, confidenceLevel],
    queryFn: () =>
      apiClient.getProbability(safeFilters, groupBy, confidenceLevel),
  });
}
