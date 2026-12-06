"use client";

import React, { useState } from "react";
import { FlaskConical, Layers } from "lucide-react";
import { PlainSummaryBox } from "@/components/shared/plain-summary-box";
import { ExportButtons } from "@/components/shared/export-buttons";
import { PageHeader } from "@/components/shared/page-header";
import { IsCanceledIgnoredNotice } from "@/components/shared/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSharedFilters } from "@/contexts/filter-context";
import {
  ChiSquarePanel,
  SensitivityPanel,
  useChiSquareQuery,
} from "@/features/hypothesis";
import { formatDecimal } from "@/lib/utils/format";

function chiSquareSummary(variable: string, decision: string, pValue: number, cramersV: number, isExploratory: boolean) {
  const isSignificant = decision === "reject H0";
  const pDisplay =
    pValue < 0.001 ? "p < 0,001" : `p ≈ ${pValue.toFixed(3).replace(".", ",")}`;

  if (isExploratory) {
    return {
      verdict: `Ada pola hubungan antara ${variable} dan pembatalan dalam data, namun ini bersifat eksploratori.`,
      verdictType: "eksploratori" as const,
      explanation: `Variabel ${variable} tidak diuji sebagai hipotesis utama. Temukan perbedaan proporsi, tetapi interpretasi harus hati-hati. (${pDisplay})`,
      technical: (
        <>
          <p>Variabel: <code>{variable}</code> × is_canceled | Metode: Chi-Square (eksploratori)</p>
          <p>p-value: {pDisplay} | α = 0,05 | Cramér&apos;s V = {formatDecimal(cramersV, 4)}</p>
          <p>Keputusan: {decision}</p>
        </>
      ),
    };
  }

  if (isSignificant) {
    const effect = cramersV < 0.1 ? "sangat lemah" : cramersV < 0.3 ? "lemah" : cramersV < 0.5 ? "sedang" : "kuat";
    return {
      verdict: `Ada asosiasi nyata antara ${variable} dan pembatalan (${pDisplay}).`,
      verdictType: "signifikan" as const,
      explanation: `Perbedaan pola pembatalan antar kategori ${variable} tidak mungkin terjadi karena kebetulan. Namun kekuatan asosiasi tergolong ${effect} (Cramér's V = ${formatDecimal(cramersV, 3)}). Ini bukan bukti sebab-akibat.`,
      technical: (
        <>
          <p>Variabel: <code>{variable}</code> × is_canceled | Metode: Chi-Square</p>
          <p>p-value: {pDisplay} | α = 0,05 | Cramér&apos;s V = {formatDecimal(cramersV, 4)}</p>
          <p>Keputusan: {decision}</p>
        </>
      ),
    };
  }

  return {
    verdict: `Belum cukup bukti statistik bahwa ${variable} berasosiasi dengan pembatalan (${pDisplay}).`,
    verdictType: "tidak-signifikan" as const,
    explanation: `Perbedaan proporsi yang terlihat bisa saja terjadi karena kebetulan. Data tidak mendukung penolakan hipotesis independensi pada α = 0,05.`,
    technical: (
      <>
        <p>Variabel: <code>{variable}</code> × is_canceled | Metode: Chi-Square</p>
        <p>p-value: {pDisplay} | α = 0,05 | Cramér&apos;s V = {formatDecimal(cramersV, 4)}</p>
        <p>Keputusan: {decision}</p>
      </>
    ),
  };
}

export default function HypothesisTestingPage() {
  const { filters } = useSharedFilters();
  const [variable, setVariable] = useState<string>("hotel");
  const chiQuery = useChiSquareQuery(variable, filters);
  const chi = chiQuery.data?.data;

  const summary = chi
    ? chiSquareSummary(variable, chi.decision, chi.p_value, chi.cramers_v, chi.is_exploratory)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Uji Hipotesis & Analisis Sensitivitas"
        description="Pengujian independensi kategorikal (Chi-Square & Cramér's V) serta perbandingan sensitivitas terhadap duplikasi baris persis."
        sampleSize={chiQuery.data?.sample_size}
        excludedMissingCount={chiQuery.data?.excluded_missing_count}
        actions={<ExportButtons report="uji-hipotesis" filters={filters} slow />}
      />

      <IsCanceledIgnoredNotice isCanceledValue={filters.is_canceled} />

      {/* Kesimpulan singkat — Tahap D */}
      {summary && (
        <PlainSummaryBox
          verdict={summary.verdict}
          verdictType={summary.verdictType}
          explanation={summary.explanation}
          technicalDetails={summary.technical}
        />
      )}

      <Tabs defaultValue="chi-square" className="space-y-4">
        <TabsList>
          <TabsTrigger value="chi-square" className="gap-2">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Uji Independensi Chi-Square
          </TabsTrigger>
          <TabsTrigger value="sensitivity" className="gap-2">
            <Layers className="h-4 w-4" aria-hidden="true" />
            Analisis Sensitivitas Duplikasi
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chi-square">
          <ChiSquarePanel variable={variable} onVariableChange={setVariable} />
        </TabsContent>

        <TabsContent value="sensitivity">
          <SensitivityPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
