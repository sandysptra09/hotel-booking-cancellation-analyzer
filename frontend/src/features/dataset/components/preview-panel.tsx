"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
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
import { useDatasetPageQuery } from "@/features/dataset/hooks/use-dataset-queries";
import { formatInt } from "@/lib/utils/format";

const PREVIEW_COLUMNS = [
  "hotel",
  "is_canceled",
  "lead_time",
  "arrival_date_year",
  "arrival_date_month",
  "customer_type",
  "deposit_type",
  "market_segment",
  "adr",
  "total_of_special_requests",
];

export function DatasetPreviewPanel() {
  const { filters, resetFilters } = useSharedFilters();
  const [page, setPage] = useState<number>(1);
  const pageSize = 25;

  const pageQuery = useDatasetPageQuery(filters, page, pageSize);
  const pageData = pageQuery.data?.data;

  if (pageQuery.isLoading) {
    return <LoadingState label="Memuat halaman dataset..." />;
  }

  if (pageQuery.isError) {
    return <ErrorState error={pageQuery.error} onRetry={() => pageQuery.refetch()} />;
  }

  if (!pageData || pageData.total_records === 0) {
    return <EmptyState onReset={resetFilters} />;
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">Pratinjau Baris Reservasi</CardTitle>
          <CardDescription>
            Menampilkan halaman {formatInt(pageData.page)} dari{" "}
            {formatInt(pageData.total_pages)} (total{" "}
            {formatInt(pageData.total_records)} baris cocok). Hanya {pageSize} baris
            per halaman yang diambil dari backend.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Sebelumnya
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(pageData.total_pages, p + 1))}
            disabled={page >= pageData.total_pages}
          >
            Berikutnya
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {PREVIEW_COLUMNS.map((col) => (
                  <TableHead key={col} className="whitespace-nowrap">
                    <code>{col}</code>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageData.items.map((row, idx) => (
                <TableRow key={idx}>
                  {PREVIEW_COLUMNS.map((col) => {
                    const val = row[col];
                    return (
                      <TableCell key={col} className="whitespace-nowrap text-xs">
                        {val === null || val === undefined ? "—" : String(val)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
