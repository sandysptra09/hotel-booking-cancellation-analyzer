import { z } from "zod";

export const SharedFiltersSchema = z
  .object({
    hotel: z.string().optional(),
    is_canceled: z.union([z.literal(0), z.literal(1)]).optional(),
    customer_type: z.string().optional(),
    deposit_type: z.string().optional(),
    market_segment: z.string().optional(),
    lead_time_min: z.number().int().min(0).optional(),
    lead_time_max: z.number().int().min(0).optional(),
  })
  .refine(
    (val) =>
      val.lead_time_min === undefined ||
      val.lead_time_max === undefined ||
      val.lead_time_min <= val.lead_time_max,
    {
      message: "lead_time_min tidak boleh lebih besar dari lead_time_max.",
      path: ["lead_time_min"],
    }
  );

const EnvelopeBaseSchema = z.object({
  sample_size: z.number(),
  excluded_missing_count: z.number().default(0),
  filters_applied: z.record(z.string(), z.unknown()).default({}),
  generated_at: z.string(),
});

export const HotelBreakdownItemSchema = z.object({
  hotel: z.string(),
  total_bookings: z.number(),
  canceled_bookings: z.number(),
  not_canceled_bookings: z.number(),
  cancellation_rate: z.number(),
});

export const OverviewResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    total_bookings: z.number(),
    canceled_bookings: z.number(),
    not_canceled_bookings: z.number(),
    cancellation_rate: z.number(),
    hotel_breakdown: z.array(HotelBreakdownItemSchema),
    arrival_date_min: z.string().nullable().optional(),
    arrival_date_max: z.string().nullable().optional(),
    anomalies: z.record(z.string(), z.number()),
  }),
});

export const ProportionCISchema = z.object({
  successes: z.number(),
  trials: z.number(),
  proportion: z.number().nullable(),
  confidence_level: z.number(),
  ci_lower: z.number().nullable(),
  ci_upper: z.number().nullable(),
  available: z.boolean(),
  warning: z.string().nullable().optional(),
});

export const GroupProportionCISchema = ProportionCISchema.extend({
  group: z.string(),
});

export const ProbabilityResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    group_by: z.string().nullable(),
    overall: ProportionCISchema,
    groups: z.array(GroupProportionCISchema),
  }),
});

export const ConfidenceIntervalResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    group_by: z.string().nullable().optional(),
    group_value: z.string().nullable().optional(),
    result: ProportionCISchema,
  }),
});

export const ChiSquareResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    variable_a: z.string(),
    variable_b: z.string(),
    is_exploratory: z.boolean(),
    method: z.string(),
    row_labels: z.array(z.string()),
    col_labels: z.array(z.string()),
    observed: z.array(z.array(z.number())),
    expected: z.array(z.array(z.number())),
    chi2_statistic: z.number(),
    degrees_of_freedom: z.number(),
    p_value: z.number(),
    p_value_display: z.string(),
    log10_p_value: z.number().nullable().optional(),
    p_value_underflow: z.boolean(),
    alpha: z.number(),
    decision: z.string(),
    cramers_v: z.number(),
    assumption_warnings: z.array(z.string()),
    multiple_testing_note: z.string(),
    sample_size: z.number(),
    excluded_missing_count: z.number(),
  }),
});

export const MannWhitneyGroupSummarySchema = z.object({
  label: z.string(),
  n: z.number(),
  median: z.number(),
  q1: z.number(),
  q3: z.number(),
  iqr: z.number(),
});

export const MannWhitneyResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    target_metric: z.string(),
    groups: z.record(z.string(), MannWhitneyGroupSummarySchema),
    u_statistic: z.number(),
    p_value: z.number(),
    p_value_display: z.string(),
    log10_p_value: z.number().nullable().optional(),
    p_value_underflow: z.boolean(),
    alpha: z.number(),
    decision: z.string(),
    alternative: z.string(),
    method: z.string(),
    has_ties: z.boolean(),
    effect_size: z.number(),
    effect_size_definition: z.string(),
    multiple_testing_note: z.string(),
    sample_size: z.number(),
    excluded_missing_count: z.number(),
  }),
});

export const DistributionResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    variable: z.string(),
    kind: z.string(),
    numeric_summary: z.record(z.string(), z.unknown()).nullable().optional(),
    bins: z
      .array(
        z.object({
          bin_start: z.number(),
          bin_end: z.number(),
          count: z.number(),
        })
      )
      .nullable()
      .optional(),
    categories: z
      .array(
        z.object({
          category: z.string(),
          count: z.number(),
          percentage: z.number(),
        })
      )
      .nullable()
      .optional(),
  }),
});

export const DatasetPageResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    items: z.array(z.record(z.string(), z.unknown())),
    page: z.number(),
    page_size: z.number(),
    total_records: z.number(),
    total_pages: z.number(),
  }),
});

export const DatasetMetadataResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    row_count: z.number(),
    column_count: z.number(),
    columns: z.array(
      z.object({
        name: z.string(),
        dtype: z.string(),
        non_missing_count: z.number(),
        missing_count: z.number(),
        missing_pct: z.number(),
        is_leakage: z.boolean(),
      })
    ),
    anomalies: z.record(z.string(), z.number()),
    manifest: z.record(z.string(), z.unknown()).nullable().optional(),
  }),
});

export const SensitivitySuiteSchema = z.object({
  sample_size: z.number(),
  overall_cancellation: ProportionCISchema,
  by_hotel: z.array(GroupProportionCISchema),
  chi_square_hotel: z.record(z.string(), z.unknown()),
  chi_square_customer_type: z.record(z.string(), z.unknown()),
  mann_whitney_lead_time: z.record(z.string(), z.unknown()),
});

export const SensitivityResponseSchema = EnvelopeBaseSchema.extend({
  data: z.object({
    deduplication_info: z.record(z.string(), z.number()),
    methodological_note: z.string(),
    full_dataset: SensitivitySuiteSchema,
    deduplicated_temporary: SensitivitySuiteSchema,
    differences: z.object({
      sample_size_diff: z.number(),
      overall_proportion_diff: z.number(),
      chi_square_hotel_cramers_v_diff: z.number(),
      chi_square_customer_type_cramers_v_diff: z.number(),
      mann_whitney_effect_size_diff: z.number(),
    }),
  }),
});
