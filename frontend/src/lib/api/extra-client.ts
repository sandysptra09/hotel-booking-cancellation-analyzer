// API client methods for insights and risk endpoints

import { API_V1_URL } from "@/lib/utils/config";
import { InsightsResponseSchema, RiskResponseSchema } from "@/lib/schemas/insights-risk";
import type { InsightsResponse, RiskResponse } from "@/lib/schemas/insights-risk";
import { ApiClientError } from "@/lib/api/client";
import { z } from "zod";

async function fetchAndValidateExtra<T>(
  path: string,
  schema: z.ZodType<T>,
  options?: RequestInit
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_V1_URL}${path}`, {
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      cache: "no-store",
      ...options,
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
      if (typeof errJson?.detail === "string") detail = errJson.detail;
    } catch {
      // ignore
    }
    const kind: ApiClientError["kind"] =
      response.status === 400 ? "validation" : response.status === 422 ? "insufficient_data" : "server";
    throw new ApiClientError(detail, response.status, kind);
  }

  const rawJson: unknown = await response.json();
  const parsed = schema.safeParse(rawJson);
  if (!parsed.success) {
    throw new ApiClientError(
      "Struktur respons API tidak sesuai dengan kontrak skema.",
      500,
      "schema"
    );
  }
  return parsed.data;
}

export const extraApiClient = {
  getInsights(): Promise<InsightsResponse> {
    return fetchAndValidateExtra("/insights", InsightsResponseSchema);
  },

  calculateRisk(body: {
    hotel?: string;
    lead_time: number;
    deposit_type?: string;
    market_segment?: string;
  }): Promise<RiskResponse> {
    return fetchAndValidateExtra("/risk", RiskResponseSchema, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
};
