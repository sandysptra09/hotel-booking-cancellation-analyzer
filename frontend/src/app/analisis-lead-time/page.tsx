"use client";

import React from "react";
import { PageHeader } from "@/components/shared/page-header";
import { IsCanceledIgnoredNotice } from "@/components/shared/states";
import { useSharedFilters } from "@/contexts/filter-context";
import {
  LeadTimeDistributionPanel,
  MannWhitneyPanel,
  useLeadTimeDistributionQuery,
} from "@/features/lead-time";

export default function LeadTimeAnalysisPage() {
  const { filters } = useSharedFilters();
  const distQuery = useLeadTimeDistributionQuery(filters, 20);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analisis Lead Time & Uji Mann–Whitney U"
        description="Eksplorasi distribusi waktu tunggu pemesanan (lead_time dalam hari) dan perbandingan non-parametrik antara reservasi yang dibatalkan dan tidak dibatalkan."
        sampleSize={distQuery.data?.sample_size}
        excludedMissingCount={distQuery.data?.excluded_missing_count}
      />

      <IsCanceledIgnoredNotice isCanceledValue={filters.is_canceled} />

      <LeadTimeDistributionPanel />
      <MannWhitneyPanel />
    </div>
  );
}
