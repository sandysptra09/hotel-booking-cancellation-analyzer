"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Percent,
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
import { KpiCard, MethodologyNote, PageHeader } from "@/components/shared/page-header";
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
import { useOverviewQuery } from "@/features/overview/hooks/use-overview-query";
import { formatInt, formatPercent } from "@/lib/utils/format";

export function OverviewPanel() {
  const { filters, resetFilters } = useSharedFilters();
  const { data, isLoading, isError, error, refetch } = useOverviewQuery(filters);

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ringkasan Dashboard"
        description="Gambaran umum jumlah reservasi, proporsi pembatalan (is_canceled), distribusi jenis hotel, dan indikator kualitas data berdasarkan filter aktif."
        sampleSize={data.sample_size}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Reservasi"
          value={formatInt(ov.total_bookings)}
          subtitle={`Cakupan: ${ov.arrival_date_min ?? "—"} s.d. ${ov.arrival_date_max ?? "—"}`}
          icon={<ClipboardList className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
        />
        <KpiCard
          title="Reservasi Dibatalkan (1)"
          value={formatInt(ov.canceled_bookings)}
          subtitle="Outcome is_canceled = 1"
          icon={<XCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />}
        />
        <KpiCard
          title="Tidak Dibatalkan (0)"
          value={formatInt(ov.not_canceled_bookings)}
          subtitle="Outcome is_canceled = 0"
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />}
        />
        <KpiCard
          title="Tingkat Pembatalan Empiris"
          value={formatPercent(ov.cancellation_rate)}
          subtitle={`${formatInt(ov.canceled_bookings)} / ${formatInt(ov.total_bookings)} reservasi`}
          icon={<Percent className="h-4 w-4 text-primary" aria-hidden="true" />}
        />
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
                  <Tooltip formatter={(value) => formatInt(Number(value))} />
                  <Legend />
                  <Bar
                    dataKey="Tidak Dibatalkan (0)"
                    fill="#059669"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="Dibatalkan (1)"
                    fill="#e11d48"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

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
              <div className="pt-2 flex items-start gap-2 text-xs text-muted-foreground">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Duplikasi persis tetap dipertahankan pada dataset utama; lihat
                  perbandingan sensitivitas pada modul Uji Hipotesis.
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Modul Analisis Lanjutan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link
                href="/probabilitas"
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full justify-between",
                })}
              >
                <span>Analisis Probabilitas &amp; Wilson CI</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/uji-hipotesis"
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full justify-between",
                })}
              >
                <span>Uji Hipotesis Chi-Square &amp; Sensitivitas</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/analisis-lead-time"
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full justify-between",
                })}
              >
                <span>Analisis Lead Time &amp; Mann–Whitney U</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/eksplorasi-dataset"
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full justify-between",
                })}
              >
                <span>Eksplorasi Dataset &amp; Metadata</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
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
    </div>
  );
}
