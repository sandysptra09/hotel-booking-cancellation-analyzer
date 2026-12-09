"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Loader2,
  Percent,
  RotateCcw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CHART_TOOLTIP_STYLE,
  KpiCard,
  MethodologyNote,
  PageHeader,
} from "@/components/shared/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  analyzeSampleTemplate,
  getCustomTemplateUrl,
  uploadAndAnalyzeCustomDataset,
} from "@/features/custom-dataset/api";
import type { CustomDatasetAnalysisData } from "@/features/custom-dataset/types";
import { cn } from "@/lib/utils";
import { formatDecimal, formatInt, formatPercent } from "@/lib/utils/format";

type GroupKey = "hotel" | "customer_type" | "deposit_type" | "market_segment";

const GROUP_LABELS: Record<GroupKey, string> = {
  hotel: "Jenis Hotel",
  customer_type: "Tipe Pelanggan",
  deposit_type: "Tipe Deposit",
  market_segment: "Segmen Pasar",
};

const FIXED_SCHEMA_INFO = [
  { col: "hotel", rule: "Teks (nama/jenis hotel)", example: "City Hotel, Resort Hotel" },
  { col: "is_canceled", rule: "Angka 0 atau 1", example: "0 = tidak batal, 1 = batal" },
  { col: "lead_time", rule: "Angka bulat ≥ 0 (hari)", example: "14, 60, 120" },
  { col: "customer_type", rule: "Teks kategori pelanggan", example: "Transient, Group, Contract" },
  { col: "deposit_type", rule: "Teks kebijakan deposit", example: "No Deposit, Non Refund" },
  { col: "market_segment", rule: "Teks kanal pemesanan", example: "Online TA, Direct, Groups" },
];

export function CustomDatasetPanel() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<CustomDatasetAnalysisData | null>(null);
  const [activeGroup, setActiveGroup] = useState<GroupKey>("hotel");

  const handleFilePicked = (file: File | null) => {
    setErrorMessage(null);
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx")) {
      setErrorMessage("Format file harus .csv atau .xlsx sesuai template.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleAnalyzeFile = async () => {
    if (!selectedFile) return;
    setErrorMessage(null);
    setIsAnalyzing(true);
    try {
      const response = await uploadAndAnalyzeCustomDataset(selectedFile);
      setResult(response.data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menganalisis file."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleTrySample = async () => {
    setErrorMessage(null);
    setSelectedFile(null);
    setIsAnalyzing(true);
    try {
      const response = await analyzeSampleTemplate();
      setResult(response.data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menjalankan contoh data template."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setSelectedFile(null);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const totalMissing = result
    ? Object.values(result.quality.missing_per_column).reduce((acc, n) => acc + n, 0)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analisis Data Sendiri (Upload Dataset)"
        description="Unggah dataset reservasi hotel milik Anda sendiri mengikuti 6 kolom baku aplikasi. Seluruh perhitungan diproses langsung di memori (stateless) tanpa mengubah dataset utama."
        sampleSize={result?.sample_size}
      />

      {/* Langkah 1: Unduh Template & Aturan Kolom Fix */}
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>1. Unduh &amp; Modifikasi Template Dataset</span>
              </CardTitle>
              <Badge variant="secondary" className="text-xs">
                6 Kolom Baku (Fix)
              </Badge>
            </div>
            <CardDescription>
              Dataset menyesuaikan format aplikasi: jangan ubah nama header kolom pada baris ke-1,
              lalu ubah atau tambahkan baris data Anda mulai baris ke-2.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <a
                href={getCustomTemplateUrl("xlsx")}
                download="template_dataset_hotel.xlsx"
                className={cn(buttonVariants({ size: "sm" }), "gap-2")}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Unduh Template Excel (.xlsx)
              </a>
              <a
                href={getCustomTemplateUrl("csv")}
                download="template_dataset_hotel.csv"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                Unduh Template CSV (.csv)
              </a>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {FIXED_SCHEMA_INFO.map((item) => (
                <div
                  key={item.col}
                  className="rounded-lg border bg-muted/30 px-3 py-2 text-xs space-y-0.5"
                >
                  <p className="font-mono font-semibold text-foreground">{item.col}</p>
                  <p className="text-muted-foreground">{item.rule}</p>
                  <p className="text-[11px] text-muted-foreground/80">
                    Contoh: {item.example}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Langkah 2: Upload File */}
        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Upload className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>2. Unggah &amp; Analisis File</span>
            </CardTitle>
            <CardDescription>
              Mendukung <code>.xlsx</code> dan <code>.csv</code> (maks. 5 MB / 50.000 baris).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-4">
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0] ?? null;
                handleFilePicked(dropped);
              }}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer",
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary/60 hover:bg-muted/30"
              )}
            >
              <Upload className="h-7 w-7 text-muted-foreground mb-2" aria-hidden="true" />
              <p className="text-sm font-medium">
                {selectedFile ? selectedFile.name : "Tarik file ke sini atau klik untuk memilih"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB • siap dianalisis`
                  : "Format .xlsx (Excel) atau .csv sesuai template"}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx"
                className="hidden"
                onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="space-y-2">
              <Button
                className="w-full gap-2"
                disabled={!selectedFile || isAnalyzing}
                onClick={handleAnalyzeFile}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Menganalisis dataset...
                  </>
                ) : (
                  <>
                    <FlaskConical className="h-4 w-4" aria-hidden="true" />
                    Analisis Dataset
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                disabled={isAnalyzing}
                onClick={handleTrySample}
              >
                Coba Langsung dengan Data Template (24 Baris)
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Validasi File Gagal</AlertTitle>
          <AlertDescription className="text-xs leading-relaxed">
            {errorMessage}
          </AlertDescription>
        </Alert>
      )}

      {/* Hasil Analisis Dataset Kustom */}
      {result && (
        <div className="space-y-6">
          <Alert>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between w-full">
              <div>
                <AlertTitle>
                  Analisis selesai: <span className="font-mono">{result.filename}</span>
                </AlertTitle>
                <AlertDescription className="text-xs">
                  {formatInt(result.sample_size)} baris reservasi diproses langsung di memori
                  (dataset utama aplikasi tidak berubah).
                  {result.quality.extra_columns_ignored.length > 0 && (
                    <>
                      {" "}
                      Kolom tambahan diabaikan:{" "}
                      <code>{result.quality.extra_columns_ignored.join(", ")}</code>.
                    </>
                  )}
                </AlertDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 shrink-0"
                onClick={handleReset}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>
          </Alert>

          {/* 4 KPI Utama */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              title="Total Reservasi"
              value={formatInt(result.overview.total_bookings)}
              subtitle={`${formatInt(result.overview.canceled_count)} batal • ${formatInt(result.overview.not_canceled_count)} tidak batal`}
              icon={<FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden="true" />}
            />
            <KpiCard
              title="Tingkat Pembatalan"
              value={
                result.overview.cancellation_rate !== null
                  ? formatPercent(result.overview.cancellation_rate, 2)
                  : "—"
              }
              subtitle={
                result.overview.ci_lower !== null && result.overview.ci_upper !== null
                  ? `Wilson 95% CI: ${formatPercent(result.overview.ci_lower, 1)} – ${formatPercent(result.overview.ci_upper, 1)}`
                  : "Interval tidak tersedia"
              }
              icon={<Percent className="h-4 w-4 text-rose-600" aria-hidden="true" />}
              tooltip="Proporsi booking yang dibatalkan beserta rentang kepercayaan Wilson 95%."
            />
            <KpiCard
              title="Median Lead Time"
              value={
                result.lead_time.summary.median !== null
                  ? `${formatDecimal(result.lead_time.summary.median, 1)} hari`
                  : "—"
              }
              subtitle={
                result.lead_time.summary.mean !== null
                  ? `Mean: ${formatDecimal(result.lead_time.summary.mean, 1)} hari • IQR: ${formatDecimal(result.lead_time.summary.iqr ?? 0, 1)}`
                  : "Data lead_time tidak tersedia"
              }
              icon={<Clock className="h-4 w-4 text-primary" aria-hidden="true" />}
              tooltip="Nilai tengah jarak waktu pesan sebelum kedatangan pada dataset yang diunggah."
            />
            <KpiCard
              title="Kualitas Data"
              value={`${formatInt(result.quality.duplicate_rows)} duplikat`}
              subtitle={`${formatInt(totalMissing)} nilai kosong pada 6 kolom wajib`}
              icon={<ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />}
              tooltip="Jumlah baris identik persis dan total sel kosong pada 6 kolom baku."
            />
          </div>

          {/* Perbandingan Kelompok */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Tingkat Pembatalan per Kelompok (Wilson 95% CI)
              </CardTitle>
              <CardDescription>
                Pilih dimensi kategori untuk membandingkan persentase pembatalan pada dataset Anda.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs
                value={activeGroup}
                onValueChange={(v) => setActiveGroup(v as GroupKey)}
              >
                <TabsList className="flex flex-wrap h-auto">
                  {(Object.keys(GROUP_LABELS) as GroupKey[]).map((key) => (
                    <TabsTrigger key={key} value={key} className="text-xs">
                      {GROUP_LABELS[key]}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {(Object.keys(GROUP_LABELS) as GroupKey[]).map((key) => {
                  const rows = result.group_probabilities[key] ?? [];
                  const chartData = rows.map((r) => ({
                    name: r.group,
                    rate: r.proportion !== null ? Number((r.proportion * 100).toFixed(2)) : 0,
                  }));

                  return (
                    <TabsContent key={key} value={key} className="space-y-4 pt-3">
                      {rows.length > 0 && (
                        <div className="h-60 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={chartData}
                              margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                              <YAxis
                                domain={[0, 100]}
                                tick={{ fontSize: 11 }}
                                tickFormatter={(v: number) => `${v}%`}
                              />
                              <Tooltip
                                contentStyle={CHART_TOOLTIP_STYLE}
                                formatter={(val) => [`${val}%`, "Tingkat Pembatalan"]}
                              />
                              <Bar dataKey="rate" fill="#e11d48" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}

                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{GROUP_LABELS[key]}</TableHead>
                            <TableHead className="text-right">Total (n)</TableHead>
                            <TableHead className="text-right">Batal (x)</TableHead>
                            <TableHead className="text-right">Proporsi</TableHead>
                            <TableHead className="text-right">Wilson 95% CI</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {rows.map((row) => (
                            <TableRow key={row.group}>
                              <TableCell className="font-medium">{row.group}</TableCell>
                              <TableCell className="text-right tabular-nums">
                                {formatInt(row.trials)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {formatInt(row.successes)}
                              </TableCell>
                              <TableCell className="text-right font-semibold tabular-nums">
                                {row.proportion !== null ? formatPercent(row.proportion, 2) : "—"}
                              </TableCell>
                              <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                                {row.ci_lower !== null && row.ci_upper !== null
                                  ? `${formatPercent(row.ci_lower, 1)} – ${formatPercent(row.ci_upper, 1)}`
                                  : "—"}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TabsContent>
                  );
                })}
              </Tabs>
            </CardContent>
          </Card>

          {/* Uji Statistik Otomatis */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Chi-Square */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Uji Independensi Chi-Square (α = 0,05)
                </CardTitle>
                <CardDescription>
                  Menguji asosiasi masing-masing variabel kategori terhadap status pembatalan.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Variabel</TableHead>
                      <TableHead className="text-right">p-value</TableHead>
                      <TableHead className="text-right">Cramér&apos;s V</TableHead>
                      <TableHead className="text-right">Keputusan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(Object.keys(GROUP_LABELS) as GroupKey[]).map((key) => {
                      const test = result.hypothesis_tests.chi_square[key];
                      return (
                        <TableRow key={key}>
                          <TableCell className="font-medium">
                            {GROUP_LABELS[key]}
                            {test.available && test.method && test.method !== "pearson_chi2" && (
                              <span className="block text-[11px] text-muted-foreground">
                                Fallback: {test.method}
                              </span>
                            )}
                          </TableCell>
                          {test.available ? (
                            <>
                              <TableCell className="text-right tabular-nums text-xs">
                                {test.p_value_display}
                              </TableCell>
                              <TableCell className="text-right tabular-nums text-xs">
                                {test.cramers_v !== undefined
                                  ? formatDecimal(test.cramers_v, 3)
                                  : "—"}
                              </TableCell>
                              <TableCell className="text-right">
                                <Badge
                                  variant={
                                    test.decision === "reject H0" ? "default" : "secondary"
                                  }
                                  className="text-[11px]"
                                >
                                  {test.decision === "reject H0"
                                    ? "Tolak H0"
                                    : "Gagal Tolak H0"}
                                </Badge>
                              </TableCell>
                            </>
                          ) : (
                            <TableCell
                              colSpan={3}
                              className="text-right text-xs text-muted-foreground"
                            >
                              Tidak cukup variasi kategori/outcome
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Mann-Whitney U */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Uji Mann–Whitney U (Lead Time vs Pembatalan)
                </CardTitle>
                <CardDescription>
                  Membandingkan distribusi peringkat jarak waktu pesan antara booking batal dan
                  tidak batal.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {result.hypothesis_tests.mann_whitney.available &&
                result.hypothesis_tests.mann_whitney.groups ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg border p-3">
                        <p className="text-xs text-muted-foreground">Median Batal</p>
                        <p className="text-lg font-bold tabular-nums">
                          {formatDecimal(
                            result.hypothesis_tests.mann_whitney.groups.canceled.median,
                            1
                          )}{" "}
                          hari
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          IQR{" "}
                          {formatDecimal(
                            result.hypothesis_tests.mann_whitney.groups.canceled.iqr,
                            1
                          )}{" "}
                          • n ={" "}
                          {formatInt(result.hypothesis_tests.mann_whitney.groups.canceled.n)}
                        </p>
                      </div>
                      <div className="rounded-lg border p-3">
                        <p className="text-xs text-muted-foreground">Median Tidak Batal</p>
                        <p className="text-lg font-bold tabular-nums">
                          {formatDecimal(
                            result.hypothesis_tests.mann_whitney.groups.not_canceled.median,
                            1
                          )}{" "}
                          hari
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          IQR{" "}
                          {formatDecimal(
                            result.hypothesis_tests.mann_whitney.groups.not_canceled.iqr,
                            1
                          )}{" "}
                          • n ={" "}
                          {formatInt(result.hypothesis_tests.mann_whitney.groups.not_canceled.n)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs">
                      <span>
                        <strong>{result.hypothesis_tests.mann_whitney.p_value_display}</strong> •
                        Rank-Biserial r ={" "}
                        <strong>
                          {formatDecimal(
                            result.hypothesis_tests.mann_whitney.effect_size ?? 0,
                            3
                          )}
                        </strong>
                      </span>
                      <Badge
                        variant={
                          result.hypothesis_tests.mann_whitney.decision === "reject H0"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {result.hypothesis_tests.mann_whitney.decision === "reject H0"
                          ? "Tolak H0 (Berbeda Nyata)"
                          : "Gagal Tolak H0"}
                      </Badge>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Uji Mann–Whitney U membutuhkan minimal 1 data batal (<code>1</code>) dan 1
                    data tidak batal (<code>0</code>).
                  </p>
                )}

                {result.lead_time.bins.length > 0 && (
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={result.lead_time.bins.map((b) => ({
                          range: `${Math.round(b.bin_start)}–${Math.round(b.bin_end)}`,
                          count: b.count,
                        }))}
                        margin={{ top: 6, right: 8, left: 0, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="range" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                        <YAxis tick={{ fontSize: 10 }} width={36} />
                        <Tooltip
                          contentStyle={CHART_TOOLTIP_STYLE}
                          formatter={(val) => [formatInt(Number(val)), "Jumlah Reservasi"]}
                        />
                        <Bar dataKey="count" fill="#2563eb" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Pratinjau Data Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Pratinjau Data Unggahan (20 Baris Pertama)
              </CardTitle>
              <CardDescription>
                Memastikan seluruh 6 kolom baku terbaca dengan benar oleh backend.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {result.quality.required_columns.map((col) => (
                      <TableHead key={col} className="font-mono text-xs">
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.preview.map((row, idx) => (
                    <TableRow key={idx}>
                      {result.quality.required_columns.map((col) => (
                        <TableCell key={col} className="text-xs tabular-nums">
                          {row[col] !== null && row[col] !== undefined ? String(row[col]) : "—"}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <MethodologyNote title="Catatan Privasi & Metodologi">
            Data yang Anda unggah hanya diproses sementara di memori server (<em>stateless</em>)
            dan tidak disimpan permanen. Seluruh hasil bersifat asosiasi observasional dari data
            yang diunggah, bukan bukti sebab-akibat maupun prediksi operasional.
          </MethodologyNote>
        </div>
      )}
    </div>
  );
}
