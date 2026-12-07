"use client";

import React, { useState } from "react";
import { Percent } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ExportButtons } from "@/components/shared/export-buttons";
import {
  CHART_TOOLTIP_STYLE,
  KpiCard,
  MethodologyNote,
  PageHeader,
} from "@/components/shared/page-header";
import { PlainSummaryBox } from "@/components/shared/plain-summary-box";
import {
  EmptyState,
  ErrorState,
  IsCanceledIgnoredNotice,
  LoadingState,
} from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSharedFilters } from "@/contexts/filter-context";
import { useChiSquareQuery } from "@/features/hypothesis/hooks/use-hypothesis-queries";
import { useProbabilityQuery } from "@/features/probability/hooks/use-probability-query";
import { formatDecimal, formatInt, formatPercent } from "@/lib/utils/format";

const GROUP_OPTIONS = [
  { value: "hotel", label: "Jenis Hotel (hotel)", exploratory: false },
  { value: "customer_type", label: "Tipe Pelanggan (customer_type)", exploratory: false },
  { value: "deposit_type", label: "Tipe Deposit (deposit_type — Eksploratori)", exploratory: true },
  { value: "market_segment", label: "Segmen Pasar (market_segment — Eksploratori)", exploratory: true },
];

const CONFIDENCE_ITEMS = [
  { value: "0.9", label: "90%" },
  { value: "0.95", label: "95% (Standar)" },
  { value: "0.99", label: "99%" },
];

export function ProbabilityPanel() {
  const { filters, resetFilters } = useSharedFilters();
  const [groupBy, setGroupBy] = useState<string>("hotel");
  const [confidenceLevel, setConfidenceLevel] = useState<number>(0.95);

  const { data, isLoading, isError, error, refetch } = useProbabilityQuery(
    filters,
    groupBy,
    confidenceLevel
  );
  const chiQuery = useChiSquareQuery(groupBy, filters);
  const chi = chiQuery.data?.data;

  const selectedOption = GROUP_OPTIONS.find((o) => o.value === groupBy);

  let summaryVerdict = "";
  let summaryVerdictType: "signifikan" | "tidak-signifikan" | "eksploratori" = "signifikan";
  let summaryExplanation = "";
  let summaryTechnical: React.ReactNode = null;

  if (selectedOption?.exploratory) {
    summaryVerdict = `Perbedaan peluang pembatalan menurut ${selectedOption.label.split(" ")[0]} belum diuji sebagai hipotesis konfirmatori.`;
    summaryVerdictType = "eksploratori";
    summaryExplanation = `Analisis ini bersifat eksploratori. Angka probabilitas bersyarat memperlihatkan kecenderungan empiris historis, bukan hubungan kausal.`;
    if (chi) {
      summaryTechnical = (
        <>
          <p>Variabel: <code>{groupBy}</code> | Status: Eksploratori</p>
          <p>Chi-Square p-value: {chi.p_value_display} | Cramér&apos;s V: {formatDecimal(chi.cramers_v, 4)}</p>
          <p>Catatan: Pengujian ad-hoc rentan terhadap inflasi tingkat kesalahan Tipe I.</p>
        </>
      );
    }
  } else if (chi) {
    const isSig = chi.decision === "reject H0";
    if (isSig) {
      summaryVerdict = `Peluang pembatalan berbeda nyata antar kategori ${groupBy === "hotel" ? "jenis hotel" : "tipe pelanggan"} (${chi.p_value_display}).`;
      summaryVerdictType = "signifikan";
      summaryExplanation = `Perbedaan probabilitas antar kelompok terbukti signifikan secara statistik (α = 0,05) dan tidak terjadi semata-mata karena kebetulan.`;
    } else {
      summaryVerdict = `Tidak ditemukan perbedaan nyata peluang pembatalan antar kategori ${groupBy === "hotel" ? "jenis hotel" : "tipe pelanggan"} (${chi.p_value_display}).`;
      summaryVerdictType = "tidak-signifikan";
      summaryExplanation = `Perbedaan yang tampak belum mencapai ambang batas signifikansi statistik pada α = 0,05.`;
    }
    summaryTechnical = (
      <>
        <p>Uji asosiasi: Chi-Square Independence Test | α = 0,05</p>
        <p>p-value: {chi.p_value_display} | χ² = {formatDecimal(chi.chi2_statistic, 2)} (df = {chi.degrees_of_freedom})</p>
        <p>Effect size (Cramér&apos;s V): {formatDecimal(chi.cramers_v, 4)}</p>
        <p>Metode estimasi interval: Wilson Score Confidence Interval</p>
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analisis Probabilitas & Confidence Interval"
        description="Estimasi probabilitas pembatalan empiris keseluruhan P(C) dan probabilitas bersyarat P(C | G) beserta Wilson Confidence Interval."
        sampleSize={data?.sample_size}
        excludedMissingCount={data?.excluded_missing_count}
        actions={
          <ExportButtons
            report="probabilitas"
            filters={filters}
            extra={{ confidence_level: confidenceLevel }}
            slow
          />
        }
      />

      <IsCanceledIgnoredNotice isCanceledValue={filters.is_canceled} />

      {summaryVerdict && (
        <PlainSummaryBox
          verdict={summaryVerdict}
          verdictType={summaryVerdictType}
          explanation={summaryExplanation}
          technicalDetails={summaryTechnical}
        />
      )}

      <Card>
        <CardContent className="p-4 flex flex-wrap items-end gap-4">
          <div className="space-y-1.5 w-full sm:w-auto sm:min-w-[320px]">
            <span id="prob-group-by-label" className="block text-xs font-medium">
              Variabel Pengelompokan (G)
            </span>
            <Select items={GROUP_OPTIONS} value={groupBy} onValueChange={(v) => v && setGroupBy(v)}>
              <SelectTrigger
                id="prob-group-by"
                aria-labelledby="prob-group-by-label"
                className="h-9 w-full text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GROUP_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 w-full sm:w-auto sm:min-w-[180px]">
            <span id="prob-ci-level-label" className="block text-xs font-medium">
              Tingkat Kepercayaan (Confidence Level)
            </span>
            <Select
              items={CONFIDENCE_ITEMS}
              value={String(confidenceLevel)}
              onValueChange={(v) => setConfidenceLevel(Number(v))}
            >
              <SelectTrigger
                id="prob-ci-level"
                aria-labelledby="prob-ci-level-label"
                className="h-9 w-full text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0.9">90%</SelectItem>
                <SelectItem value="0.95">95% (Standar)</SelectItem>
                <SelectItem value="0.99">99%</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {selectedOption?.exploratory && (
            <Badge variant="secondary" className="mb-1">
              Perbandingan Eksploratori
            </Badge>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingState label="Menghitung probabilitas empiris dan Wilson CI..." />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data || data.sample_size === 0 ? (
        <EmptyState onReset={resetFilters} />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <KpiCard
              title="Probabilitas Pembatalan Keseluruhan"
              value={formatPercent(data.data.overall.proportion)}
              subtitle={`${formatInt(data.data.overall.successes)} / ${formatInt(data.data.overall.trials)} reservasi`}
              icon={<Percent className="h-4 w-4 text-primary" aria-hidden="true" />}
            />
            <KpiCard
              title={`Wilson ${Math.round(confidenceLevel * 100)}% Confidence Interval`}
              value={
                data.data.overall.available
                  ? `${formatPercent(data.data.overall.ci_lower)} – ${formatPercent(data.data.overall.ci_upper)}`
                  : "Tidak Tersedia"
              }
              subtitle="Batas bawah s.d. batas atas estimasi proporsi"
            />
            <KpiCard
              title="Jumlah Kategori Kelompok"
              value={formatInt(data.data.groups.length)}
              subtitle={`Dikelompokkan menurut ${groupBy}`}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Perbandingan Probabilitas Pembatalan Menurut {groupBy}
              </CardTitle>
              <CardDescription>
                Persentase pembatalan empiris pada setiap kategori dengan ukuran sampel
                total n = {formatInt(data.sample_size)}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div
                className="h-72 w-full"
                role="img"
                aria-label="Grafik probabilitas pembatalan per kategori"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.data.groups.map((g) => ({
                      group: g.group,
                      persentase:
                        g.proportion !== null ? Number((g.proportion * 100).toFixed(2)) : 0,
                      trials: g.trials,
                    }))}
                    margin={{ top: 10, right: 20, left: 16, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="group" tick={{ fontSize: 11 }} />
                    <YAxis
                      width={72}
                      domain={[0, 100]}
                      ticks={[0, 20, 40, 60, 80, 100]}
                      tickFormatter={(v: number) => `${v}%`}
                      tick={{ fontSize: 12 }}
                      label={{
                        value: "Probabilitas Pembatalan (%)",
                        angle: -90,
                        position: "insideLeft",
                        dx: -10,
                        style: { textAnchor: "middle", fontSize: 11 },
                      }}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(val, _name, item) => [
                        `${val}% (n = ${formatInt((item?.payload as { trials?: number })?.trials)})`,
                        "Probabilitas",
                      ]}
                    />
                    <Bar dataKey="persentase" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kategori ({groupBy})</TableHead>
                    <TableHead className="text-right">Pembilang (x)</TableHead>
                    <TableHead className="text-right">Penyebut (n)</TableHead>
                    <TableHead className="text-right">Probabilitas</TableHead>
                    <TableHead className="text-right">
                      Wilson CI ({Math.round(confidenceLevel * 100)}%)
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.groups.map((g) => (
                    <TableRow key={g.group}>
                      <TableCell className="font-medium">{g.group}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatInt(g.successes)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatInt(g.trials)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatPercent(g.proportion)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {g.available
                          ? `${formatPercent(g.ci_lower)} – ${formatPercent(g.ci_upper)}`
                          : g.warning || "Tidak tersedia"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <MethodologyNote>
            Setiap probabilitas dihitung sebagai proporsi empiris pembilang{" "}
            <code>x</code> (jumlah <code>is_canceled=1</code>) dibagi penyebut{" "}
            <code>n</code> (total reservasi valid pada kelompok terkait). Interval
            kepercayaan menggunakan metode Wilson score karena lebih stabil pada
            proporsi ekstrem dibandingkan pendekatan normal Wald.
          </MethodologyNote>
        </>
      )}
    </div>
  );
}
