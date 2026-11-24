"use client";

import React from "react";
import {
  AlertCircle,
  DatabaseZap,
  Info,
  RefreshCw,
  SearchX,
  WifiOff,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiClientError } from "@/lib/api/client";

export function LoadingState({
  label = "Memuat hasil analisis dari backend...",
}: {
  label?: string;
}) {
  return (
    <div className="space-y-4" role="status" aria-live="polite" aria-label={label}>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="p-6 space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="p-6 space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

export function EmptyState({
  title = "Tidak ada data yang cocok dengan filter aktif",
  description = "Ubah atau atur ulang filter di atas untuk menampilkan kembali hasil analisis statistik.",
  onReset,
}: {
  title?: string;
  description?: string;
  onReset?: () => void;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
        <SearchX className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground max-w-md">{description}</p>
        </div>
        {onReset && (
          <Button variant="outline" size="sm" onClick={onReset}>
            Atur Ulang Filter
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  const isApiErr = error instanceof ApiClientError;
  const kind = isApiErr ? error.kind : "server";
  const message =
    error instanceof Error
      ? error.message
      : "Terjadi kesalahan saat memuat data analisis.";

  let title = "Gagal Memuat Data";
  let Icon = AlertCircle;
  if (kind === "network") {
    title = "Backend API Tidak Dapat Diakses";
    Icon = WifiOff;
  } else if (kind === "insufficient_data") {
    title = "Sampel Tidak Mencukupi untuk Pengujian Statistik";
    Icon = DatabaseZap;
  } else if (kind === "validation") {
    title = "Parameter Filter Tidak Valid";
  }

  return (
    <Alert variant="destructive" role="alert">
      <Icon className="h-4 w-4" aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="mt-2 space-y-3">
        <p>{message}</p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Coba Lagi
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function IsCanceledIgnoredNotice({
  isCanceledValue,
}: {
  isCanceledValue: 0 | 1 | undefined;
}) {
  if (isCanceledValue === undefined) return null;

  return (
    <Alert className="border-amber-300 bg-amber-50/70 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
      <Info className="h-4 w-4" aria-hidden="true" />
      <AlertTitle>Filter `is_canceled` Dinonaktifkan pada Modul Ini</AlertTitle>
      <AlertDescription>
        Filter status pembatalan (<code>is_canceled={isCanceledValue}</code>) tidak
        diterapkan pada analisis probabilitas dan uji hipotesis karena metode ini
        membutuhkan kedua kelompok outcome (<code>is_canceled=0</code> dan{" "}
        <code>is_canceled=1</code>) agar perbandingan tetap valid.
      </AlertDescription>
    </Alert>
  );
}
