import type { z } from "zod";
import { API_V1_URL } from "@/lib/utils/config";
import {
  ChiSquareResponseSchema,
  ConfidenceIntervalResponseSchema,
  DatasetMetadataResponseSchema,
  DatasetPageResponseSchema,
  DistributionResponseSchema,
  MannWhitneyResponseSchema,
  OverviewResponseSchema,
  ProbabilityResponseSchema,
  SensitivityResponseSchema,
} from "@/lib/schemas/api";
import type {
  ChiSquareResponse,
  ConfidenceIntervalResponse,
  DatasetMetadataResponse,
  DatasetPageResponse,
  DistributionResponse,
  MannWhitneyResponse,
  OverviewResponse,
  ProbabilityResponse,
  SensitivityResponse,
  SharedFilters,
} from "@/types/api";

export class ApiClientError extends Error {
  statusCode: number;
  kind: "validation" | "not_found" | "insufficient_data" | "server" | "network" | "schema";

  constructor(
    message: string,
    statusCode: number,
    kind: ApiClientError["kind"]
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.kind = kind;
  }
}

export function buildQueryParams(
  filters: SharedFilters | undefined,
  extra: Record<string, string | number | undefined>,
  includeIsCanceled: boolean
): string {
  const params = new URLSearchParams();

  if (filters) {
    if (filters.hotel) params.set("hotel", filters.hotel);
    if (includeIsCanceled && filters.is_canceled !== undefined) {
      params.set("is_canceled", String(filters.is_canceled));
    }
    if (filters.customer_type) params.set("customer_type", filters.customer_type);
    if (filters.deposit_type) params.set("deposit_type", filters.deposit_type);
    if (filters.market_segment) params.set("market_segment", filters.market_segment);
    if (filters.lead_time_min !== undefined) {
      params.set("lead_time_min", String(filters.lead_time_min));
    }
    if (filters.lead_time_max !== undefined) {
      params.set("lead_time_max", String(filters.lead_time_max));
    }
  }

  for (const [k, v] of Object.entries(extra)) {
    if (v !== undefined && v !== "") {
      params.set(k, String(v));
    }
  }

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

async function fetchAndValidate<T>(
  path: string,
  schema: z.ZodType<T>
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_V1_URL}${path}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    throw new ApiClientError(
      "Tidak dapat terhubung ke server backend FastAPI. Pastikan layanan backend sedang berjalan.",
      0,
      "network"
    );
  }

  if (!response.ok) {
    let detail = `Permintaan gagal dengan kode status ${response.status}.`;
    try {
      const errJson = (await response.json()) as { detail?: unknown };
      if (typeof errJson?.detail === "string") {
        detail = errJson.detail;
      }
    } catch {
      // Abaikan kegagalan parsing JSON error
    }

    const kind: ApiClientError["kind"] =
      response.status === 400
        ? "validation"
        : response.status === 404
        ? "not_found"
        : response.status === 422
        ? "insufficient_data"
        : "server";

    throw new ApiClientError(detail, response.status, kind);
  }

  const rawJson: unknown = await response.json();
  const parsed = schema.safeParse(rawJson);
  if (!parsed.success) {
    throw new ApiClientError(
      "Struktur respons API tidak sesuai dengan kontrak skema yang diharapkan.",
      500,
      "schema"
    );
  }
  return parsed.data;
}

export const apiClient = {
  getOverview(filters?: SharedFilters): Promise<OverviewResponse> {
    const qs = buildQueryParams(filters, {}, true);
    return fetchAndValidate(`/overview${qs}`, OverviewResponseSchema);
  },

  getProbability(
    filters?: SharedFilters,
    groupBy?: string,
    confidenceLevel = 0.95
  ): Promise<ProbabilityResponse> {
    const qs = buildQueryParams(
      filters,
      { group_by: groupBy, confidence_level: confidenceLevel },
      false
    );
    return fetchAndValidate(`/probability${qs}`, ProbabilityResponseSchema);
  },

  getConfidenceInterval(
    filters?: SharedFilters,
    groupBy?: string,
    groupValue?: string,
    confidenceLevel = 0.95
  ): Promise<ConfidenceIntervalResponse> {
    const qs = buildQueryParams(
      filters,
      {
        group_by: groupBy,
        group_value: groupValue,
        confidence_level: confidenceLevel,
      },
      false
    );
    return fetchAndValidate(
      `/confidence-interval${qs}`,
      ConfidenceIntervalResponseSchema
    );
  },

  getChiSquare(
    variable: string,
    filters?: SharedFilters,
    alpha = 0.05
  ): Promise<ChiSquareResponse> {
    const qs = buildQueryParams(filters, { variable, alpha }, false);
    return fetchAndValidate(`/hypothesis/chi-square${qs}`, ChiSquareResponseSchema);
  },

  getMannWhitney(
    filters?: SharedFilters,
    alternative: "two-sided" | "less" | "greater" = "two-sided",
    alpha = 0.05
  ): Promise<MannWhitneyResponse> {
    const qs = buildQueryParams(
      filters,
      { target_metric: "lead_time", alternative, alpha },
      false
    );
    return fetchAndValidate(
      `/hypothesis/mann-whitney${qs}`,
      MannWhitneyResponseSchema
    );
  },

  getDistributions(
    variable: string,
    filters?: SharedFilters,
    bins = 20
  ): Promise<DistributionResponse> {
    const qs = buildQueryParams(filters, { variable, bins }, true);
    return fetchAndValidate(`/distributions${qs}`, DistributionResponseSchema);
  },

  getDatasetPage(
    filters?: SharedFilters,
    page = 1,
    pageSize = 25
  ): Promise<DatasetPageResponse> {
    const qs = buildQueryParams(
      filters,
      { page, page_size: pageSize },
      true
    );
    return fetchAndValidate(`/dataset${qs}`, DatasetPageResponseSchema);
  },

  getDatasetMetadata(): Promise<DatasetMetadataResponse> {
    return fetchAndValidate("/dataset/metadata", DatasetMetadataResponseSchema);
  },

  getDuplicateSensitivity(): Promise<SensitivityResponse> {
    return fetchAndValidate("/sensitivity/duplicates", SensitivityResponseSchema);
  },
};
