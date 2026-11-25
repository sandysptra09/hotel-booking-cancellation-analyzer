"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { extraApiClient } from "@/lib/api/extra-client";
import type { RiskResponse } from "@/lib/schemas/insights-risk";

export function useRiskCalculator() {
  const [result, setResult] = useState<RiskResponse | null>(null);

  const mutation = useMutation({
    mutationFn: extraApiClient.calculateRisk,
    onSuccess: (data) => setResult(data),
  });

  return { mutation, result };
}
