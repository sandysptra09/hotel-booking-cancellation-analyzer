"use client";

import { useQuery } from "@tanstack/react-query";
import { extraApiClient } from "@/lib/api/extra-client";

export function useInsightsQuery() {
  return useQuery({
    queryKey: ["insights"],
    queryFn: () => extraApiClient.getInsights(),
    staleTime: 5 * 60_000, // insights are dataset-wide, cache 5 min
  });
}
