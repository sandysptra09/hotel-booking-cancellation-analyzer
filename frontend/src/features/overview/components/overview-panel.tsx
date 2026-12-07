"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  Lightbulb,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ExportButtons } from "@/components/shared/export-buttons";
import {
  CHART_TOOLTIP_STYLE,
  MethodologyNote,
  PageHeader,
} from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSharedFilters } from "@/contexts/filter-context";
import { useUIMode } from "@/contexts/ui-mode-context";
import { useChiSquareQuery } from "@/features/hypothesis/hooks/use-hypothesis-queries";
import { useInsightsQuery } from "@/features/insights/hooks/use-insights-query";
import { useOverviewQuery } from "@/features/overview/hooks/use-overview-query";
import { formatInt, formatPercent } from "@/lib/utils/format";

/** Grid titik 10×10: merah = batal, hijau = tidak batal */
function CancellationDotGrid({ rate }: { rate: number }) {
  const canceledDots = Math.round(rate * 100);
  return (
    <div
      className="grid gap-0.5"
      style={{ gridTemplateColumns: "repeat(10, 1fr)" }}
      role="img"
      aria-label={`Visualisasi: dari 100 booking, sekitar ${canceledDots} dibatalkan`}
    >
      {Array.from({ length: 100 }, (_, i) => (
        <div
          key={i}
          className={`w-4 h-4 rounded-sm ${
            i < canceledDots ? "bg-rose-500" : "bg-emerald-500"
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

/** Kalimat Chi-Square otomatis dari hasil backend */
function ChiSquareSentence({
  variable,
  pValue,
  decision,
  canceledHigher,
}: {
  variable: string;
  pValue: number;
  decision: string;
  canceledHigher: boolean;
}) {
  const isSignificant = decision === "reject H0";
  const pDisplay =
    pValue < 0.001
      ? "p < 0,001"
      : pValue < 0.01
      ? `p < 0,01`
      : `p ≈ ${pValue.toFixed(3).replace(".", ",")}`;

  if (!isSignificant) {
    return (
      <p className="text-sm text-muted-foreground">
        Perbedaan tingkat pembatalan antara jenis hotel tidak cukup bukti statistiknya (
        {pDisplay}).
      </p>
    );
  }

  const higherLabel =
    variable === "hotel" ? (canceledHigher ? "City Hotel" : "Resort Hotel") : variable;

  return (
    <p className="text-sm">
      <span className="font-semibold">{higherLabel}</span> lebih sering dibatalkan.
      Selisihnya nyata, bukan kebetulan ({pDisplay}).
    </p>
  );
}

export function OverviewPanel() {
  const { filters, resetFilters } = useSharedFilters();
  const { isSimple } = useUIMode();
  const { data, isLoading, isError, error, refetch } = useOverviewQuery(filters);
  const chiQuery = useChiSquareQuery("hotel", filters);
  const insightsQuery = useInsightsQuery();

  if (isLoading) {
    return <LoadingState label="Memuat ringkasan dashboard..." />;
  }

  if (isError) {
    return <ErrorState error={error} onRetry={() => refetch()} />;
  }

  if (!data || data.data.total_bookings === 0) {
    return <EmptyState onReset={resetFilters} />;
  }

  const ov = data.data;
  const chartData = ov.hotel_breakdown.map((item) => ({
    hotel: item.hotel,
    "Tidak Dibatalkan (0)": item.not_canceled_bookings,
    "Dibatalkan (1)": item.canceled_bookings,
  }));

  const canceledPer100 = Math.round(ov.cancellation_rate * 100);

  // Tentukan hotel dengan tingkat batal lebih tinggi
  const sortedByRate = [...ov.hotel_breakdown].sort(
    (a, b) => b.cancellation_rate - a.cancellation_rate
  );
  const highestCanceledHotel = sortedByRate[0]?.hotel ?? "";

  // Chi-square hotel
  const chi = chiQuery.data?.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ringkasan Dashboard"
        description={
          isSimple
            ? "Gambaran pola pembatalan reservasi hotel dari data historis."
            : "Gambaran umum jumlah reservasi, proporsi pembatalan (is_canceled), distribusi jenis hotel, dan indikator kualitas data berdasarkan filter aktif."
        }
        sampleSize={isSimple ? undefined : data.sample_size}
        actions={<ExportButtons report="ringkasan" filters={filters} />}
      />

      {/* === MODE SEDERHANA === */}
      {isSimple ? (
        <>
          {/* Kartu utama berkalimat natural */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col lg:flex-row gap-6 items-start">
                <div className="flex-1 space-y-3">
                  <p className="text-3xl font-bold leading-tight">
                    Dari{" "}
                    <span className="text-foreground">100</span> booking,{" "}
                    <span className="text-rose-600">{canceledPer100}</span> dibatalkan
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {formatInt(ov.canceled_bookings)} dari {formatInt(ov.total_bookings)} reservasi
                    dalam dataset historis (Jul 2015 – Agu 2017).
                  </p>

                  {/* Kartu per hotel */}
                  <div className="grid gap-3 sm:grid-cols-2 pt-2">
                    {ov.hotel_breakdown.map((h) => (
                      <div
                        key={h.hotel}
                        className="rounded-lg border bg-card p-4 space-y-1 transition-shadow duration-200 hover:shadow-sm"
                      >
                        <p className="text-sm font-semibold">{h.hotel}</p>
                        <p className="text-2xl font-bold tabular-nums">
                          {formatPercent(h.cancellation_rate)}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <XCircle className="h-3.5 w-3.5 text-rose-500" />
                          <span>{formatInt(h.canceled_bookings)} batal</span>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          <span>{formatInt(h.not_canceled_bookings)} jadi</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Grid titik 10x10 */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">
                    Per 100 booking:
                  </p>
                  <CancellationDotGrid rate={ov.cancellation_rate} />
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <span className="inline-block w-3 h-3 rounded-sm bg-rose-500" /> Dibatalkan
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block w-3 h-3 rounded-sm bg-emerald-500" /> Tidak Dibatalkan
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Grafik batang + kalimat Chi-Square */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Pembatalan per Jenis Hotel
              </CardTitle>
              <CardDescription>
                n = {formatInt(data.sample_size)} reservasi
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className="h-64 w-full"
                role="img"
                aria-label="Grafik batang pembatalan per hotel"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 20, left: 16, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="hotel" tick={{ fontSize: 12 }} />
                    <YAxis
                      width={78}
                      tick={{ fontSize: 12 }}
                      tickFormatter={(v: number) => formatInt(v)}
                      label={{
                        value: "Jumlah Reservasi",
                        angle: -90,
                        position: "insideLeft",
                        dx: -10,
                        style: { textAnchor: "middle", fontSize: 11 },
                      }}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value) => formatInt(Number(value))}
                    />
                    <Legend />
                    <Bar dataKey="Tidak Dibatalkan (0)" fill="#059669" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Dibatalkan (1)" fill="#e11d48" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Kalimat Chi-Square otomatis */}
              {chi && !chiQuery.isLoading && (
                <div className="rounded-md bg-muted/60 p-3">
                  <ChiSquareSentence
                    variable="hotel"
                    pValue={chi.p_value}
                    decision={chi.decision}
                    canceledHigher={highestCanceledHotel === "City Hotel"}
                  />
                </div>
              )}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Jenis Hotel</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Dibatalkan</TableHead>
                    <TableHead className="text-right">Tidak Dibatalkan</TableHead>
                    <TableHead className="text-right">Tingkat Batal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ov.hotel_breakdown.map((row) => (
                    <TableRow key={row.hotel}>
                      <TableCell className="font-medium">{row.hotel}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatInt(row.total_bookings)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatInt(row.canceled_bookings)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatInt(row.not_canceled_bookings)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatPercent(row.cancellation_rate)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Kartu Temuan Utama */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" aria-hidden="true" />
                Temuan Utama
              </CardTitle>
              <CardDescription>
                3 insight terpenting dari seluruh dataset
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {insightsQuery.isLoading ? (
                <p className="text-sm text-muted-foreground">Memuat temuan...</p>
              ) : insightsQuery.isError || !insightsQuery.data ? (
                <p className="text-sm text-muted-foreground">
                  Insight sementara tidak tersedia.
                </p>
              ) : (
                <>
                  {insightsQuery.data.data.insights.slice(0, 3).map((ins) => (
                    <div
                      key={ins.id}
                      className="flex items-start gap-3 rounded-md border p-3"
                    >
                      <div className="flex-1 space-y-0.5">
                        <p className="text-sm font-semibold">{ins.title}</p>
                        <p className="text-xs text-muted-foreground">{ins.summary}</p>
                      </div>
                      <Link
                        href={ins.detail_href}
                        className={buttonVariants({ variant: "ghost", size: "sm" })}
                        aria-label={`Lihat detail: ${ins.title}`}
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  ))}
                  <Link
                    href="/insight"
                    className={buttonVariants({
                      variant: "outline",
                      className: "w-full justify-between",
                    })}
                  >
                    <span>Lihat semua insight</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        /* === MODE STATISTIK (tampilan asli) === */
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* KPI lama dipertahankan di mode statistik */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Reservasi
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight tabular-nums">
                  {formatInt(ov.total_bookings)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Cakupan: {ov.arrival_date_min ?? "—"} s.d. {ov.arrival_date_max ?? "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Reservasi Dibatalkan (1)
                </CardTitle>
                <XCircle className="h-4 w-4 text-rose-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight tabular-nums">
                  {formatInt(ov.canceled_bookings)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Outcome is_canceled = 1</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Tidak Dibatalkan (0)
                </CardTitle>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight tabular-nums">
                  {formatInt(ov.not_canceled_bookings)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Outcome is_canceled = 0</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Tingkat Pembatalan Empiris
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight tabular-nums">
                  {formatPercent(ov.cancellation_rate)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatInt(ov.canceled_bookings)} / {formatInt(ov.total_bookings)} reservasi
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  Distribusi Status Pembatalan Menurut Jenis Hotel
                </CardTitle>
                <CardDescription>
                  Perbandingan jumlah reservasi Dibatalkan (1) dan Tidak Dibatalkan (0)
                  pada City Hotel dan Resort Hotel (n = {formatInt(data.sample_size)}).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  className="h-72 w-full"
                  role="img"
                  aria-label="Grafik batang distribusi status pembatalan per hotel"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 20, left: 16, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="hotel" tick={{ fontSize: 12 }} />
                      <YAxis
                        width={78}
                        tick={{ fontSize: 12 }}
                        tickFormatter={(v: number) => formatInt(v)}
                        label={{
                          value: "Jumlah Reservasi",
                          angle: -90,
                          position: "insideLeft",
                          dx: -10,
                          style: { textAnchor: "middle", fontSize: 11 },
                        }}
                      />
                      <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value) => formatInt(Number(value))}
                    />
                      <Legend />
                      <Bar dataKey="Tidak Dibatalkan (0)" fill="#059669" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Dibatalkan (1)" fill="#e11d48" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Kalimat Chi-Square otomatis juga di mode statistik */}
                {chi && !chiQuery.isLoading && (
                  <div className="rounded-md bg-muted/60 p-3">
                    <ChiSquareSentence
                      variable="hotel"
                      pValue={chi.p_value}
                      decision={chi.decision}
                      canceledHigher={highestCanceledHotel === "City Hotel"}
                    />
                  </div>
                )}

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Jenis Hotel (hotel)</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Dibatalkan (1)</TableHead>
                      <TableHead className="text-right">Tidak Dibatalkan (0)</TableHead>
                      <TableHead className="text-right">Tingkat Pembatalan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ov.hotel_breakdown.map((row) => (
                      <TableRow key={row.hotel}>
                        <TableCell className="font-medium">{row.hotel}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatInt(row.total_bookings)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatInt(row.canceled_bookings)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatInt(row.not_canceled_bookings)}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatPercent(row.cancellation_rate)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <div className="space-y-4">
              {/* Ringkasan Kualitas Data — hanya di mode statistik */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <CalendarRange className="h-4 w-4 text-primary" aria-hidden="true" />
                    Ringkasan Kualitas Data Aktif
                  </CardTitle>
                  <CardDescription>
                    Catatan observasi khusus pada populasi terfilter saat ini.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Duplikasi baris persis</span>
                    <Badge variant="outline">
                      {formatInt(ov.anomalies.exact_duplicate_extra_rows ?? 0)} baris
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Observasi adr &lt; 0</span>
                    <Badge variant="outline">
                      {formatInt(ov.anomalies.negative_adr_count ?? 0)} baris
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Total tamu nol</span>
                    <Badge variant="outline">
                      {formatInt(ov.anomalies.zero_total_guests_count ?? 0)} baris
                    </Badge>
                  </div>
                  <div className="pt-2 text-xs text-muted-foreground">
                    Duplikasi persis tetap dipertahankan; lihat sensitivitas di Uji Hipotesis.
                  </div>
                </CardContent>
              </Card>

              {/* Modul Analisis Lanjutan — hanya di mode statistik */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Modul Analisis Lanjutan</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {[
                    { href: "/probabilitas", label: "Analisis Probabilitas & Wilson CI" },
                    { href: "/uji-hipotesis", label: "Uji Hipotesis Chi-Square & Sensitivitas" },
                    { href: "/analisis-lead-time", label: "Analisis Lead Time & Mann–Whitney U" },
                    { href: "/eksplorasi-dataset", label: "Eksplorasi Dataset & Metadata" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={buttonVariants({
                        variant: "outline",
                        className: "w-full justify-between",
                      })}
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          <MethodologyNote>
            Seluruh angka di atas dihitung langsung oleh backend FastAPI dari variabel{" "}
            <code>is_canceled</code> (<code>1</code> = dibatalkan, <code>0</code> = tidak
            dibatalkan). Kolom <code>reservation_status</code> dan{" "}
            <code>reservation_status_date</code> dikecualikan sebagai prediktor untuk
            mencegah kebocoran informasi hasil (*outcome leakage*). Perbedaan proporsi
            observasional tidak membuktikan hubungan sebab-akibat.
          </MethodologyNote>
        </>
      )}
    </div>
  );
}
