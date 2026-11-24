"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { stripOutcomeFilter } from "@/lib/utils/filters";
import type { SharedFilters } from "@/types/api";

export function useChiSquareQuery(variable: string, filters: SharedFilters) {
  const safeFilters = stripOutcomeFilter(filters);
  return useQuery({
    queryKey: ["chi-square", variable, safeFilters],
    queryFn: () => apiClient.getChiSquare(variable, safeFilters, 0.05),
  });
}

export function useDuplicateSensitivityQuery() {
  return useQuery({
    queryKey: ["sensitivity-duplicates"],
    queryFn: () => apiClient.getDuplicateSensitivity(),
  });
}
