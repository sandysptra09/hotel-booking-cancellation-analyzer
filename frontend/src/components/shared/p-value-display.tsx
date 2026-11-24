import React from "react";
import { formatDecimal } from "@/lib/utils/format";

/**
 * Komponen tampilan p-value yang aman terhadap numerical underflow float64.
 */
export function PValueDisplay({
  pValue,
  pValueDisplay,
  pValueUnderflow,
  log10PValue,
}: {
  pValue: number;
  pValueDisplay: string;
  pValueUnderflow: boolean;
  log10PValue?: number | null;
}) {
  return (
    <div>
      <div className="text-2xl font-bold tabular-nums">{pValueDisplay}</div>
      <p className="text-xs text-muted-foreground mt-1 tabular-nums">
        {pValueUnderflow
          ? log10PValue !== null && log10PValue !== undefined
            ? `Underflow numerik (log10 p ≈ ${formatDecimal(log10PValue, 1)})`
            : "Underflow numerik float64 (sangat kecil)"
          : log10PValue !== null && log10PValue !== undefined
          ? `log10(p) = ${formatDecimal(log10PValue, 2)}`
          : `Nilai eksak: ${pValue.toExponential(3)}`}
      </p>
    </div>
  );
}
