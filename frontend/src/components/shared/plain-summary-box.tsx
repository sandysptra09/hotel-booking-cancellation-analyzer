"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

interface PlainSummaryBoxProps {
  /** Kesimpulan singkat satu kalimat untuk non-statistik */
  verdict: string;
  /** "signifikan" | "tidak-signifikan" | "eksploratori" */
  verdictType?: "signifikan" | "tidak-signifikan" | "eksploratori";
  /** Kalimat penjelasan tambahan (1-2 kalimat) */
  explanation?: string;
  /** Konten teknis yang dilipat */
  technicalDetails?: React.ReactNode;
}

const VERDICT_STYLES: Record<string, string> = {
  signifikan: "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:text-rose-100",
  "tidak-signifikan": "bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-900/40 dark:text-slate-200",
  eksploratori: "bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100",
};

const VERDICT_LABELS: Record<string, string> = {
  signifikan: "Ya, berbeda nyata",
  "tidak-signifikan": "Tidak berbeda nyata",
  eksploratori: "Belum diuji formal (eksploratori)",
};

export function PlainSummaryBox({
  verdict,
  verdictType = "signifikan",
  explanation,
  technicalDetails,
}: PlainSummaryBoxProps) {
  const [techOpen, setTechOpen] = useState(false);
  const style = VERDICT_STYLES[verdictType] ?? VERDICT_STYLES.signifikan;

  return (
    <div className={cn("rounded-lg border p-4 space-y-3", style)}>
      <div className="flex items-start gap-3">
        <Lightbulb className="h-5 w-5 shrink-0 mt-0.5 opacity-80" aria-hidden="true" />
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
              Kesimpulan singkat
            </span>
            <span className="rounded-full bg-current/10 px-2 py-0.5 text-xs font-bold border border-current/20">
              {VERDICT_LABELS[verdictType]}
            </span>
          </div>
          <p className="text-sm font-semibold leading-snug">{verdict}</p>
          {explanation && (
            <p className="text-sm opacity-80 leading-relaxed">{explanation}</p>
          )}
        </div>
      </div>

      {technicalDetails && (
        <div className="border-t border-current/10 pt-2">
          <button
            type="button"
            onClick={() => setTechOpen((p) => !p)}
            className="flex items-center gap-1.5 text-xs font-medium opacity-70 hover:opacity-100 transition-opacity"
            aria-expanded={techOpen}
          >
            {techOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            {techOpen ? "Sembunyikan detail teknis" : "Lihat detail teknis"}
          </button>
          {techOpen && (
            <div className="mt-3 rounded-md bg-background/60 p-3 text-xs text-foreground space-y-1">
              {technicalDetails}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
