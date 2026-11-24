import type { z } from "zod";
import type {
  ChiSquareResponseSchema,
  ConfidenceIntervalResponseSchema,
  DatasetMetadataResponseSchema,
  DatasetPageResponseSchema,
  DistributionResponseSchema,
  GroupProportionCISchema,
  HotelBreakdownItemSchema,
  MannWhitneyResponseSchema,
  OverviewResponseSchema,
  ProbabilityResponseSchema,
  ProportionCISchema,
  SensitivityResponseSchema,
  SharedFiltersSchema,
} from "@/lib/schemas/api";

export type SharedFilters = z.infer<typeof SharedFiltersSchema>;
export type HotelBreakdownItem = z.infer<typeof HotelBreakdownItemSchema>;
export type OverviewResponse = z.infer<typeof OverviewResponseSchema>;
export type ProportionCI = z.infer<typeof ProportionCISchema>;
export type GroupProportionCI = z.infer<typeof GroupProportionCISchema>;
export type ProbabilityResponse = z.infer<typeof ProbabilityResponseSchema>;
export type ConfidenceIntervalResponse = z.infer<typeof ConfidenceIntervalResponseSchema>;
export type ChiSquareResponse = z.infer<typeof ChiSquareResponseSchema>;
export type MannWhitneyResponse = z.infer<typeof MannWhitneyResponseSchema>;
export type DistributionResponse = z.infer<typeof DistributionResponseSchema>;
export type DatasetPageResponse = z.infer<typeof DatasetPageResponseSchema>;
export type DatasetMetadataResponse = z.infer<typeof DatasetMetadataResponseSchema>;
export type SensitivityResponse = z.infer<typeof SensitivityResponseSchema>;
