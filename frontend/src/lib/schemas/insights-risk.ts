// Zod schemas and types for new endpoints: insights & risk

import { z } from "zod";

export const InsightCardSchema = z.object({
  id: z.string(),
  category: z.string(),
  title: z.string(),
  value: z.string(),
  summary: z.string(),
  detail_href: z.string(),
  stat_note: z.string(),
});

export const InsightsResponseSchema = z.object({
  sample_size: z.number(),
  excluded_missing_count: z.number().default(0),
  filters_applied: z.record(z.string(), z.unknown()).default({}),
  generated_at: z.string(),
  data: z.object({
    insights: z.array(InsightCardSchema),
    count: z.number(),
  }),
});

export const ProportionCISchema2 = z.object({
  successes: z.number(),
  trials: z.number(),
  proportion: z.number().nullable(),
  confidence_level: z.number(),
  ci_lower: z.number().nullable(),
  ci_upper: z.number().nullable(),
  available: z.boolean(),
  warning: z.string().nullable().optional(),
});

export const RiskResponseSchema = z.object({
  sample_size: z.number(),
  excluded_missing_count: z.number().default(0),
  filters_applied: z.record(z.string(), z.unknown()).default({}),
  generated_at: z.string(),
  data: z.object({
    trials: z.number(),
    canceled: z.number(),
    proportion: z.number(),
    risk_level: z.enum(["rendah", "sedang", "tinggi"]),
    risk_badge: z.string(),
    plain_summary: z.string(),
    low_sample_warning: z.string().nullable(),
    wilson_ci: ProportionCISchema2,
    methodological_note: z.string(),
  }),
});

export type InsightCard = z.infer<typeof InsightCardSchema>;
export type InsightsResponse = z.infer<typeof InsightsResponseSchema>;
export type RiskResponse = z.infer<typeof RiskResponseSchema>;
