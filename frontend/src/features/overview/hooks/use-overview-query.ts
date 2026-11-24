"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import type { SharedFilters } from "@/types/api";

export function useOverviewQuery(filters: SharedFilters) {
  return useQuery({
    queryKey: ["overview", filters],
    queryFn: () => apiClient.getOverview(filters),
  });
}
