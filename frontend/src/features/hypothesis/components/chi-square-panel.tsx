"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { MethodologyNote } from "@/components/shared/page-header";
import { PValueDisplay } from "@/components/shared/p-value-display";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { formatDecimal, formatInt } from "@/lib/utils/format";

const CHI_SQUARE_VARS = [
  { value: "hotel", label: "Jenis Hotel (hotel) — Utama" },
  { value: "customer_type", label: "Tipe Pelanggan (customer_type) — Utama" },
  { value: "deposit_type", label: "Tipe Deposit (deposit_type) — Eksploratori" },
  { value: "market_segment", label: "Segmen Pasar (market_segment) — Eksploratori" },
];

export function ChiSquarePanel({
  variable,
  onVariableChange,
}: {
  variable: string;
  onVariableChange: (next: string) => void;
}) {
  const { filters, resetFilters } = useSharedFilters();
  const chiQuery = useChiSquareQuery(variable, filters);
  const chi = chiQuery.data?.data;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-4">
          <div className="space-y-1.5 w-full sm:w-auto sm:min-w-[320px]">
            <span id="chi-var-label" className="block text-xs font-medium">
              Variabel Kategorikal yang Diuji terhadap <code>is_canceled</code>
            </span>
            <Select items={CHI_SQUARE_VARS} value={variable} onValueChange={(v) => v && onVariableChange(v)}>
              <SelectTrigger
                id="chi-var"
                aria-labelledby="chi-var-label"
                className="h-9 w-full text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHI_SQUARE_VARS.map((v) => (
                  <SelectItem key={v.value} value={v.value}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {chi?.is_exploratory && (
            <Badge variant="secondary">Analisis Eksploratori</Badge>
          )}
        </CardContent>
      </Card>

      {chiQuery.isLoading ? (
        <LoadingState label="Menjalankan uji chi-square di backend..." />
      ) : chiQuery.isError ? (
        <ErrorState error={chiQuery.error} onRetry={() => chiQuery.refetch()} />
      ) : !chi ? (
        <EmptyState onReset={resetFilters} />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground">
                  Statistik Uji (χ²) &amp; df
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {formatDecimal(chi.chi2_statistic, 2)}
                </div>
                <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                  df = {formatInt(chi.degrees_of_freedom)} | Metode: <code>{chi.method}</code>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground">
                  p-value (α = {formatDecimal(chi.alpha, 2)})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <PValueDisplay
                  pValue={chi.p_value}
                  pValueDisplay={chi.p_value_display}
                  pValueUnderflow={chi.p_value_underflow}
                  log10PValue={chi.log10_p_value}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground">
                  Effect Size (Cramér&apos;s V)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {formatDecimal(chi.cramers_v, 4)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Kekuatan asosiasi praktis (0 = tidak ada, 1 = sempurna)
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground">
                  Keputusan Terhadap Hipotesis Nol (H0)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge
                  variant={chi.decision === "reject H0" ? "default" : "secondary"}
                  className="text-sm"
                >
                  {chi.decision === "reject H0"
                    ? "Tolak H0 (Signifikan)"
                    : "Gagal Tolak H0"}
                </Badge>
                <p className="text-xs text-muted-foreground mt-2">
                  {chi.decision === "reject H0"
                    ? `Terdapat bukti statistik asosiasi antara ${chi.variable_a} dan is_canceled.`
                    : `Belum cukup bukti untuk menyatakan asosiasi antara ${chi.variable_a} dan is_canceled.`}
                </p>
              </CardContent>
            </Card>
          </div>

          {chi.assumption_warnings.length > 0 && (
            <Alert className="border-amber-300 bg-amber-50/70 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Peringatan Asumsi Frekuensi Harapan</AlertTitle>
              <AlertDescription className="text-xs mt-1 space-y-1">
                {chi.assumption_warnings.map((w, idx) => (
                  <p key={idx}>{w}</p>
                ))}
              </AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Tabel Kontingensi: Observasi vs Frekuensi Harapan ({chi.variable_a} × is_canceled)
              </CardTitle>
              <CardDescription>
                H0: {chi.variable_a} dan is_canceled saling independen. H1:{" "}
                {chi.variable_a} dan is_canceled berasosiasi (n ={" "}
                {formatInt(chi.sample_size)}).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{chi.variable_a}</TableHead>
                    <TableHead className="text-right">
                      is_canceled = 0 (Obs / Harapan)
                    </TableHead>
                    <TableHead className="text-right">
                      is_canceled = 1 (Obs / Harapan)
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {chi.row_labels.map((label, rIdx) => (
                    <TableRow key={label}>
                      <TableCell className="font-medium">{label}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatInt(chi.observed[rIdx]?.[0])} /{" "}
                        <span className="text-muted-foreground">
                          ({formatDecimal(chi.expected[rIdx]?.[0], 1)})
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatInt(chi.observed[rIdx]?.[1])} /{" "}
                        <span className="text-muted-foreground">
                          ({formatDecimal(chi.expected[rIdx]?.[1], 1)})
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <MethodologyNote>
            {chi.multiple_testing_note} Signifikansi statistik (p-value) tidak sama
            dengan besarnya dampak praktis (Cramér&apos;s V), dan asosiasi
            observasional tidak membuktikan hubungan sebab-akibat.
          </MethodologyNote>
        </div>
      )}
    </div>
  );
}
