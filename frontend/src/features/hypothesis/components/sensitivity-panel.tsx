"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { useDuplicateSensitivityQuery } from "@/features/hypothesis/hooks/use-hypothesis-queries";
import { formatDecimal, formatInt, formatPercent } from "@/lib/utils/format";

export function SensitivityPanel() {
  const sensQuery = useDuplicateSensitivityQuery();

  if (sensQuery.isLoading) {
    return <LoadingState label="Memuat perbandingan sensitivitas duplikasi..." />;
  }

  if (sensQuery.isError) {
    return <ErrorState error={sensQuery.error} onRetry={() => sensQuery.refetch()} />;
  }

  if (!sensQuery.data) {
    return <EmptyState />;
  }

  const sens = sensQuery.data.data;

  return (
    <div className="space-y-4">
      <Alert className="border-amber-300 bg-amber-50/70 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        <AlertTitle>Peringatan Metodologis: Asumsi Independensi Observasi</AlertTitle>
        <AlertDescription className="text-xs mt-1">
          {sens.methodological_note}
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Perbandingan Dataset Utama vs Tanpa Duplikat Persis Sementara
          </CardTitle>
          <CardDescription>
            Baris asli: {formatInt(sens.deduplication_info.original_rows)} |
            Duplikat persis tambahan:{" "}
            {formatInt(sens.deduplication_info.removed_exact_duplicates)} | Baris
            terdeduplikasi sementara:{" "}
            {formatInt(sens.deduplication_info.deduplicated_rows)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metrik Statistik</TableHead>
                <TableHead className="text-right">
                  Dataset Utama (n = {formatInt(sens.full_dataset.sample_size)})
                </TableHead>
                <TableHead className="text-right">
                  Tanpa Duplikat Sementara (n ={" "}
                  {formatInt(sens.deduplicated_temporary.sample_size)})
                </TableHead>
                <TableHead className="text-right">Selisih</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">
                  Probabilitas Pembatalan Keseluruhan
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPercent(sens.full_dataset.overall_cancellation.proportion)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPercent(
                    sens.deduplicated_temporary.overall_cancellation.proportion
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPercent(sens.differences.overall_proportion_diff)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">
                  Chi-Square hotel (Cramér&apos;s V)
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    Number(sens.full_dataset.chi_square_hotel.cramers_v),
                    4
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    Number(sens.deduplicated_temporary.chi_square_hotel.cramers_v),
                    4
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    sens.differences.chi_square_hotel_cramers_v_diff,
                    4
                  )}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">
                  Chi-Square customer_type (Cramér&apos;s V)
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    Number(sens.full_dataset.chi_square_customer_type.cramers_v),
                    4
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    Number(
                      sens.deduplicated_temporary.chi_square_customer_type
                        .cramers_v
                    ),
                    4
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    sens.differences.chi_square_customer_type_cramers_v_diff,
                    4
                  )}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">
                  Mann–Whitney U lead_time (Rank-Biserial r)
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    Number(sens.full_dataset.mann_whitney_lead_time.effect_size),
                    4
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    Number(
                      sens.deduplicated_temporary.mann_whitney_lead_time
                        .effect_size
                    ),
                    4
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatDecimal(
                    sens.differences.mann_whitney_effect_size_diff,
                    4
                  )}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
