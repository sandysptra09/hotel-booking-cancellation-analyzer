import type { SharedFilters } from "@/types/api";

/**
 * Menghapus filter `is_canceled` untuk endpoint perbandingan dua kelas outcome
 * (probabilitas, confidence interval, chi-square, dan Mann-Whitney U).
 */
export function stripOutcomeFilter(filters: SharedFilters): SharedFilters {
  const rest = { ...filters };
  delete rest.is_canceled;
  return rest;
}
