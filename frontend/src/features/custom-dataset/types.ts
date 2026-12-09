export interface CustomGroupProbability {
  group: string;
  successes: number;
  trials: number;
  proportion: number | null;
  confidence_level: number;
  ci_lower: number | null;
  ci_upper: number | null;
  available: boolean;
  warning: string | null;
}

export interface CustomChiSquareItem {
  available: boolean;
  variable: string;
  reason: string | null;
  method?: string;
  chi2_statistic?: number;
  degrees_of_freedom?: number;
  p_value?: number;
  p_value_display?: string;
  cramers_v?: number;
  decision?: string;
  sample_size?: number;
  assumption_warnings?: string[];
}

export interface CustomMannWhitneyResult {
  available: boolean;
  reason: string | null;
  u_statistic?: number;
  p_value?: number;
  p_value_display?: string;
  decision?: string;
  method?: string;
  has_ties?: boolean;
  effect_size?: number;
  sample_size?: number;
  groups?: {
    canceled: { n: number; median: number; q1: number; q3: number; iqr: number };
    not_canceled: { n: number; median: number; q1: number; q3: number; iqr: number };
  };
}

export interface CustomDatasetAnalysisData {
  filename: string;
  sample_size: number;
  overview: {
    total_bookings: number;
    canceled_count: number;
    not_canceled_count: number;
    cancellation_rate: number | null;
    ci_lower: number | null;
    ci_upper: number | null;
    confidence_level: number;
  };
  lead_time: {
    summary: {
      available: boolean;
      mean: number | null;
      median: number | null;
      std: number | null;
      min: number | null;
      max: number | null;
      q1: number | null;
      q3: number | null;
      iqr: number | null;
    };
    bins: Array<{ bin_start: number; bin_end: number; count: number }>;
  };
  group_probabilities: Record<
    "hotel" | "customer_type" | "deposit_type" | "market_segment",
    CustomGroupProbability[]
  >;
  hypothesis_tests: {
    chi_square: Record<
      "hotel" | "customer_type" | "deposit_type" | "market_segment",
      CustomChiSquareItem
    >;
    mann_whitney: CustomMannWhitneyResult;
  };
  quality: {
    duplicate_rows: number;
    missing_per_column: Record<string, number>;
    extra_columns_ignored: string[];
    required_columns: string[];
  };
  preview: Array<Record<string, string | number | null>>;
}

export interface CustomDatasetAnalysisResponse {
  data: CustomDatasetAnalysisData;
  meta: {
    stateless: boolean;
    generated_at: string;
  };
}
