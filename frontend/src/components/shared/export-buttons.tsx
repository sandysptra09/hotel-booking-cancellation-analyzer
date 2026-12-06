"use client";

import React, { useState } from "react";
import { FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildQueryParams } from "@/lib/api/client";
import { API_V1_URL } from "@/lib/utils/config";
import type { SharedFilters } from "@/types/api";

type ExportFormat = "xlsx" | "pdf";

export type ExportReport =
  | "ringkasan"
  | "insight"
  | "probabilitas"
  | "uji-hipotesis"
  | "analisis-lead-time"
  | "kalkulator-risiko"
  | "eksplorasi-dataset";

const FORMAT_LABEL: Record<ExportFormat, string> = { xlsx: "Excel", pdf: "PDF" };

function fileNameFrom(response: Response, fallback: string): string {
  const header = response.headers.get("Content-Disposition") ?? "";
  return /filename="([^"]+)"/.exec(header)?.[1] ?? fallback;
}

/**
 * Tombol unduh laporan Excel/PDF. Laporan dibuat sepenuhnya oleh backend
 * (`/api/v1/export/{report}`); komponen ini hanya mengirim filter aktif.
 */
export function ExportButtons({
  report,
  filters,
  extra = {},
  disabled = false,
  slow = false,
}: {
  report: ExportReport;
  filters?: SharedFilters;
  extra?: Record<string, string | number | undefined>;
  disabled?: boolean;
  /** Tampilkan peringatan bahwa laporan butuh waktu sekitar satu menit. */
  slow?: boolean;
}) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(format: ExportFormat) {
    setBusy(format);
    setError(null);
    try {
      const query = buildQueryParams(filters, { ...extra, format }, true);
      const response = await fetch(`${API_V1_URL}/export/${report}${query}`);
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.detail ?? `Laporan gagal dibuat (HTTP ${response.status}).`);
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = fileNameFrom(response, `laporan-${report}.${format}`);
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Backend tidak dapat dihubungi. Pastikan server FastAPI berjalan."
          : (err as Error).message
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1 md:items-end">
      <div className="flex gap-2" role="group" aria-label="Unduh laporan">
        {(["xlsx", "pdf"] as const).map((format) => {
          const Icon = format === "xlsx" ? FileSpreadsheet : FileText;
          return (
            <Button
              key={format}
              variant="outline"
              size="sm"
              disabled={disabled || busy !== null}
              onClick={() => download(format)}
              aria-busy={busy === format}
            >
              {busy === format ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Icon aria-hidden="true" />
              )}
              {busy === format ? "Menyiapkan…" : `Unduh ${FORMAT_LABEL[format]}`}
            </Button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {busy && slow ? "Laporan ini butuh sekitar satu menit untuk dibuat." : null}
      </p>
      {error && (
        <p className="text-xs text-destructive max-w-xs md:text-right" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
