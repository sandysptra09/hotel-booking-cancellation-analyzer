"use client";

import React from "react";
import { PlainSummaryBox } from "@/components/shared/plain-summary-box";
import { ExportButtons } from "@/components/shared/export-buttons";
import { PageHeader } from "@/components/shared/page-header";
import { IsCanceledIgnoredNotice } from "@/components/shared/states";
import { useSharedFilters } from "@/contexts/filter-context";
import {
  LeadTimeDistributionPanel,
  MannWhitneyPanel,
  useLeadTimeDistributionQuery,
  useMannWhitneyQuery,
} from "@/features/lead-time";
import { formatDecimal } from "@/lib/utils/format";

export default function LeadTimeAnalysisPage() {
  const { filters } = useSharedFilters();
  const distQuery = useLeadTimeDistributionQuery(filters, 20);
  const mwQuery = useMannWhitneyQuery(filters, "two-sided");
  const mw = mwQuery.data?.data;

  // Kesimpulan bahasa biasa untuk Mann-Whitney
  let mwVerdict = "";
  let mwVerdictType: "signifikan" | "tidak-signifikan" | "eksploratori" = "signifikan";
  let mwExplanation = "";
  let mwTechnical: React.ReactNode = null;

  if (mw) {
    const isSignificant = mw.decision === "reject H0";
    const pDisplay =
      mw.p_value < 0.001
        ? "p < 0,001"
        : `p ≈ ${mw.p_value.toFixed(3).replace(".", ",")}`;
    const canceledMedian = mw.groups.canceled?.median ?? 0;
    const notCanceledMedian = mw.groups.not_canceled?.median ?? 0;

    if (isSignificant) {
      mwVerdict = `Booking yang dibatalkan cenderung dipesan jauh lebih awal (median ${canceledMedian.toFixed(0)} vs ${notCanceledMedian.toFixed(0)} hari).`;
      mwVerdictType = "signifikan";
      mwExplanation = `Perbedaan distribusi waktu tunggu ini tidak mungkin terjadi karena kebetulan (${pDisplay}). Efek asosiasi: ${formatDecimal(Math.abs(mw.effect_size), 3)} (rank-biserial). Ini hanya asosiasi observasional.`;
    } else {
      mwVerdict = `Distribusi waktu pesan antara booking batal dan tidak batal tidak berbeda secara statistik (${pDisplay}).`;
      mwVerdictType = "tidak-signifikan";
      mwExplanation = `Perbedaan median yang terlihat (${canceledMedian.toFixed(0)} vs ${notCanceledMedian.toFixed(0)} hari) belum cukup bukti untuk disimpulkan nyata pada α = 0,05.`;
    }

    mwTechnical = (
      <>
        <p>Uji: Mann–Whitney U | Arah: two-sided | Metode: {mw.method}</p>
        <p>U statistik: {mw.u_statistic.toFixed(0)} | p-value: {pDisplay} | α = 0,05</p>
        <p>Effect size (rank-biserial r): {formatDecimal(mw.effect_size, 4)}</p>
        <p>Ties: {mw.has_ties ? "Ya" : "Tidak"}</p>
        <p>n = {mw.sample_size.toLocaleString("id-ID")}</p>
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analisis Lead Time & Uji Mann–Whitney U"
        description="Eksplorasi distribusi waktu tunggu pemesanan (lead_time dalam hari) dan perbandingan non-parametrik antara reservasi yang dibatalkan dan tidak dibatalkan."
        sampleSize={distQuery.data?.sample_size}
        excludedMissingCount={distQuery.data?.excluded_missing_count}
        actions={<ExportButtons report="analisis-lead-time" filters={filters} />}
      />

      <IsCanceledIgnoredNotice isCanceledValue={filters.is_canceled} />

      {/* Kesimpulan singkat — Tahap D */}
      {mw && (
        <PlainSummaryBox
          verdict={mwVerdict}
          verdictType={mwVerdictType}
          explanation={mwExplanation}
          technicalDetails={mwTechnical}
        />
      )}

      <LeadTimeDistributionPanel />
      <MannWhitneyPanel />
    </div>
  );
}
