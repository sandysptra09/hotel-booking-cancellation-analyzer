"use client";

import React, { useState } from "react";
import { Clock } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { InfoTooltip } from "@/components/shared/info-tooltip";
import {
  CHART_TOOLTIP_STYLE,
  KpiCard,
  MethodologyNote,
} from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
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
import { useSharedFilters } from "@/contexts/filter-context";
import { useLeadTimeDistributionQuery } from "@/features/lead-time/hooks/use-lead-time-queries";
import { formatDecimal, formatInt } from "@/lib/utils/format";

export function LeadTimeDistributionPanel() {
  const { filters, resetFilters } = useSharedFilters();
  const [bins, setBins] = useState<number>(20);
  const distQuery = useLeadTimeDistributionQuery(filters, bins);

  if (distQuery.isLoading) {
    return <LoadingState label="Memuat distribusi lead_time..." />;
  }

  if (distQuery.isError) {
    return <ErrorState error={distQuery.error} onRetry={() => distQuery.refetch()} />;
  }

  if (!distQuery.data || distQuery.data.sample_size === 0) {
    return <EmptyState onReset={resetFilters} />;
  }

  const numSummary = distQuery.data.data.numeric_summary as
    | Record<string, number | boolean | null>
    | undefined;
  const histBins = distQuery.data.data.bins ?? [];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Mean lead_time"
          value={`${formatDecimal(numSummary?.mean as number, 2)} hari`}
          subtitle={`SD (ddof=1): ${formatDecimal(numSummary?.std as number, 2)} hari`}
          icon={<Clock className="h-4 w-4 text-primary" aria-hidden="true" />}
          tooltip="Rata-rata jarak hari dari pesan sampai check-in. Karena ada sebagian kecil booking yang dipesan sangat jauh hari (hingga 737 hari), angka rata-rata mudah ikut tertarik naik."
        />
        <KpiCard
          title="Median lead_time"
          value={`${formatDecimal(numSummary?.median as number, 1)} hari`}
          subtitle={`IQR: ${formatDecimal(numSummary?.iqr as number, 1)} hari`}
          tooltip="Nilai tengah jarak waktu pesan (separuh booking lebih cepat dari ini, separuhnya lebih lama). Lebih mewakili mayoritas tamu saat data miring. IQR adalah lebar rentang setengah data di tengah."
        />
        <KpiCard
          title="Kuartil (Q1 – Q3)"
          value={`${formatDecimal(numSummary?.q1 as number, 1)} – ${formatDecimal(numSummary?.q3 as number, 1)}`}
          subtitle="Persentil ke-25 hingga ke-75 (hari)"
          tooltip="Rentang waktu pesan dari 50% tamu di bagian tengah (setelah 25% tercepat dan 25% terlama disisihkan), sehingga menggambarkan kebiasaan umum tanpa terpengaruh angka ekstrem."
        />
        <KpiCard
          title="Rentang (Min – Maks)"
          value={`${formatInt(numSummary?.min as number)} – ${formatInt(numSummary?.max as number)} hari`}
          subtitle={`n = ${formatInt(distQuery.data.sample_size)} observasi`}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              Histogram Distribusi lead_time (hari)
            </CardTitle>
            <CardDescription>
              Sebaran frekuensi waktu tunggu pemesanan hingga tanggal kedatangan (n ={" "}
              {formatInt(distQuery.data.sample_size)}).
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <span id="bins-select-label" className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap">
              <span>Jumlah Bin:</span>
              <InfoTooltip
                label="Penjelasan Jumlah Bin"
                content="Jumlah batang pada grafik histogram. Mengubah ini hanya memperhalus tampilan grafik, tidak mengubah angka statistik maupun hasil uji."
              />
            </span>
            <Select
              value={String(bins)}
              onValueChange={(v) => setBins(Number(v))}
            >
              <SelectTrigger
                id="bins-select"
                aria-labelledby="bins-select-label"
                className="h-8 w-20 text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="30">30</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className="h-72 w-full"
            role="img"
            aria-label="Histogram distribusi lead_time"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={histBins.map((b) => ({
                  range: `${Math.round(b.bin_start)}–${Math.round(b.bin_end)}`,
                  count: b.count,
                }))}
                margin={{ top: 10, right: 16, left: 18, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 10 }}
                  interval="preserveStartEnd"
                  label={{
                    value: "Rentang lead_time (hari)",
                    position: "insideBottom",
                    offset: -16,
                    style: { fontSize: 11 },
                  }}
                />
                <YAxis
                  width={68}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => formatInt(v)}
                  label={{
                    value: "Frekuensi",
                    angle: -90,
                    position: "insideLeft",
                    dx: -12,
                    style: { fontSize: 11, textAnchor: "middle" },
                  }}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(val) => [formatInt(Number(val)), "Jumlah Reservasi"]}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <MethodologyNote title="Catatan Interpretasi Histogram Lead Time">
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong>Bentuk sebaran:</strong>{" "}
                {typeof numSummary?.mean === "number" &&
                typeof numSummary?.median === "number" &&
                numSummary.mean > numSummary.median ? (
                  <>
                    Rata-rata ({formatDecimal(numSummary.mean, 2)} hari) lebih besar dari
                    median ({formatDecimal(numSummary.median, 1)} hari), menandakan distribusi
                    miring ke kanan (<em>right-skewed</em>) — mayoritas tamu pesan dekat hari-H,
                    sebagian kecil pesan jauh hari sebelumnya.
                  </>
                ) : (
                  <>
                    Grafik menunjukkan pola sebaran jarak waktu pemesanan (dalam hari) pada
                    populasi filter aktif.
                  </>
                )}
              </li>
              <li>
                <strong>Ukuran utama:</strong> Median dan rentang Q1–Q3 lebih mewakili kebiasaan
                umum dibanding rata-rata saat data miring.
              </li>
              <li>
                <strong>Alasan uji di bawah:</strong> Karena sebaran tidak normal, perbandingan
                booking batal vs tidak batal memakai uji non-parametrik{" "}
                <strong>Mann–Whitney U</strong>, bukan uji-t.
              </li>
            </ul>
          </MethodologyNote>
        </CardContent>
      </Card>
    </div>
  );
}
