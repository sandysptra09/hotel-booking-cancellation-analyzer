"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import type { SharedFilters } from "@/types/api";

export function useDatasetPageQuery(
  filters: SharedFilters,
  page: number,
  pageSize: number
) {
  return useQuery({
    queryKey: ["dataset-page", filters, page, pageSize],
    queryFn: () => apiClient.getDatasetPage(filters, page, pageSize),
  });
}

export function useDatasetMetadataQuery() {
  return useQuery({
    queryKey: ["dataset-metadata"],
    queryFn: () => apiClient.getDatasetMetadata(),
  });
}
