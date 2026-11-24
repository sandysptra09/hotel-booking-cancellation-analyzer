"use client";

import React from "react";
import { KpiCard } from "@/components/shared/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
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
import { useDatasetMetadataQuery } from "@/features/dataset/hooks/use-dataset-queries";
import { formatDecimal, formatInt } from "@/lib/utils/format";

export function DatasetMetadataPanel() {
  const metaQuery = useDatasetMetadataQuery();
  const metaData = metaQuery.data?.data;

  if (metaQuery.isLoading) {
    return <LoadingState label="Memuat metadata dan profil kualitas dataset..." />;
  }

  if (metaQuery.isError) {
    return <ErrorState error={metaQuery.error} onRetry={() => metaQuery.refetch()} />;
  }

  if (!metaData) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Baris Dataset Penuh"
          value={formatInt(metaData.row_count)}
          subtitle="File mentah tetap read-only"
        />
        <KpiCard
          title="Jumlah Kolom"
          value={formatInt(metaData.column_count)}
          subtitle="Terverifikasi pada Phase 01"
        />
        <KpiCard
          title="Duplikasi Baris Persis"
          value={formatInt(metaData.anomalies.exact_duplicate_extra_rows ?? 0)}
          subtitle="Dipertahankan pada dataset utama"
        />
        <KpiCard
          title="Anomali Domain (adr < 0 / Tamu 0)"
          value={`${formatInt(metaData.anomalies.negative_adr_count ?? 0)} / ${formatInt(metaData.anomalies.zero_total_guests_count ?? 0)}`}
          subtitle="Didokumentasikan tanpa penghapusan"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Skema Kolom, Missingness &amp; Penandaan Outcome Leakage
          </CardTitle>
          <CardDescription>
            Kolom bertanda <code>Leakage</code> dilarang digunakan sebagai variabel
            penjelas karena mengandung informasi hasil pasca-reservasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Kolom</TableHead>
                <TableHead>Tipe Data</TableHead>
                <TableHead className="text-right">Valid</TableHead>
                <TableHead className="text-right">Missing</TableHead>
                <TableHead className="text-right">% Missing</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metaData.columns.map((col) => (
                <TableRow key={col.name}>
                  <TableCell className="font-medium">
                    <code>{col.name}</code>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {col.dtype}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatInt(col.non_missing_count)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatInt(col.missing_count)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatDecimal(col.missing_pct, 2)}%
                  </TableCell>
                  <TableCell>
                    {col.is_leakage ? (
                      <Badge variant="destructive" className="text-xs">
                        Leakage (Dikecualikan)
                      </Badge>
                    ) : col.name === "is_canceled" ? (
                      <Badge variant="default" className="text-xs">
                        Target Outcome
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">
                        Tersedia
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
