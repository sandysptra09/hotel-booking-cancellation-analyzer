"use client";

import React, { useState } from "react";
import { InfoTooltip } from "@/components/shared/info-tooltip";
import { MethodologyNote } from "@/components/shared/page-header";
import { PValueDisplay } from "@/components/shared/p-value-display";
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
import { useMannWhitneyQuery } from "@/features/lead-time/hooks/use-lead-time-queries";
import { formatDecimal, formatInt } from "@/lib/utils/format";

const ALTERNATIVE_ITEMS = [
  { value: "two-sided", label: "Two-sided (Dua sisi)" },
  { value: "greater", label: "Greater (1 > 0)" },
  { value: "less", label: "Less (1 < 0)" },
];

export function MannWhitneyPanel() {
  const { filters, resetFilters } = useSharedFilters();
  const [alternative, setAlternative] = useState<"two-sided" | "less" | "greater">(
    "two-sided"
  );

  const mwQuery = useMannWhitneyQuery(filters, alternative);
  const mw = mwQuery.data?.data;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-1.5 text-base">
            <span>Uji Non-Parametrik Mann–Whitney U (lead_time menurut is_canceled)</span>
            <InfoTooltip
              label="Penjelasan Uji Mann-Whitney U"
              content="Uji statistik non-parametrik untuk membandingkan dua kelompok terpisah (booking batal vs tidak batal) berdasarkan urutan peringkatnya. Dipakai sebagai pengganti uji-t saat sebaran data miring dan tidak berdistribusi normal."
            />
          </CardTitle>
          <CardDescription>
            H0: Distribusi lead_time sama antara reservasi dibatalkan dan tidak
            dibatalkan. H1: Distribusi kedua kelompok berbeda.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <span id="mw-alt-label" className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap">
            <span>Arah Uji:</span>
            <InfoTooltip
              label="Penjelasan Arah Uji"
              content="Pilihan arah pengujian: Two-sided melihat apakah kedua kelompok berbeda (bawaan). Greater menguji apakah booking batal dipesan lebih awal. Less sebaliknya."
            />
          </span>
          <Select
            items={ALTERNATIVE_ITEMS}
            value={alternative}
            onValueChange={(v) =>
              v && setAlternative(v as "two-sided" | "less" | "greater")
            }
          >
            <SelectTrigger
              id="mw-alt"
              aria-labelledby="mw-alt-label"
              className="h-8 w-36 text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="two-sided">Two-sided (Dua sisi)</SelectItem>
              <SelectItem value="greater">Greater (1 &gt; 0)</SelectItem>
              <SelectItem value="less">Less (1 &lt; 0)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {mwQuery.isLoading ? (
          <LoadingState label="Menjalankan uji Mann-Whitney U..." />
        ) : mwQuery.isError ? (
          <ErrorState error={mwQuery.error} onRetry={() => mwQuery.refetch()} />
        ) : !mw ? (
          <EmptyState onReset={resetFilters} />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border p-3 space-y-1">
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Statistik U</span>
                  <InfoTooltip
                    label="Penjelasan Statistik U"
                    content="Hasil perbandingan urutan waktu pesan antar pasangan booking batal vs tidak batal (pengganti uji-t karena data miring). Metode asymptotic dipakai karena sampel besar dan Ties: Ya berarti ada banyak jumlah hari yang kembar."
                  />
                </p>
                <p className="text-lg font-bold tabular-nums">{formatInt(mw.u_statistic)}</p>
                <p className="text-xs text-muted-foreground">
                  Metode: <code>{mw.method}</code> | Ties: {mw.has_ties ? "Ya" : "Tidak"}
                </p>
              </div>
              <div className="rounded-lg border p-3 space-y-1">
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>p-value (α = {formatDecimal(mw.alpha, 2)})</span>
                  <InfoTooltip
                    label="Penjelasan p-value"
                    content="Ukuran seberapa kuat bukti bahwa perbedaan ini bukan kebetulan. Jika nilainya di bawah 0,05, perbedaannya dianggap nyata secara statistik."
                  />
                </p>
                <PValueDisplay
                  pValue={mw.p_value}
                  pValueDisplay={mw.p_value_display}
                  pValueUnderflow={mw.p_value_underflow}
                  log10PValue={mw.log10_p_value}
                />
              </div>
              <div className="rounded-lg border p-3 space-y-1">
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Effect Size (Rank-Biserial r)</span>
                  <InfoTooltip
                    label="Penjelasan Rank-Biserial"
                    content="Mengukur seberapa besar perbedaan waktu pesan (skala −1 sampai +1). Makin jauh dari 0, makin besar bedanya: <0,1 sangat lemah, 0,1–0,3 lemah, 0,3–0,5 sedang, ≥0,5 kuat."
                  />
                </p>
                <p className="text-lg font-bold tabular-nums">{formatDecimal(mw.effect_size, 4)}</p>
                <p className="text-xs text-muted-foreground">
                  Positif = is_canceled=1 berperingkat lebih tinggi
                </p>
              </div>
              <div className="rounded-lg border p-3 space-y-1">
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Keputusan terhadap H0</span>
                  <InfoTooltip
                    label="Penjelasan Keputusan H0"
                    content="Kesimpulan akhir uji: 'Tolak H0' berarti pola waktu pesan antara booking batal dan tidak batal berbeda nyata. Tetap dibaca sebagai hubungan/asosiasi, bukan sebab-akibat."
                  />
                </p>
                <Badge
                  variant={mw.decision === "reject H0" ? "default" : "secondary"}
                >
                  {mw.decision === "reject H0"
                    ? "Tolak H0 (Distribusi Berbeda)"
                    : "Gagal Tolak H0"}
                </Badge>
                <p className="text-xs text-muted-foreground mt-1">
                  n = {formatInt(mw.sample_size)}
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kelompok Outcome</TableHead>
                  <TableHead className="text-right">Jumlah (n)</TableHead>
                  <TableHead className="text-right">Median (hari)</TableHead>
                  <TableHead className="text-right">Q1 (hari)</TableHead>
                  <TableHead className="text-right">Q3 (hari)</TableHead>
                  <TableHead className="text-right">IQR (hari)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {["canceled", "not_canceled"].map((key) => {
                  const grp = mw.groups[key];
                  if (!grp) return null;
                  return (
                    <TableRow key={key}>
                      <TableCell className="font-medium">
                        {key === "canceled"
                          ? "Dibatalkan (is_canceled=1)"
                          : "Tidak Dibatalkan (is_canceled=0)"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatInt(grp.n)}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatDecimal(grp.median, 1)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatDecimal(grp.q1, 1)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatDecimal(grp.q3, 1)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatDecimal(grp.iqr, 1)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <MethodologyNote title="Catatan Interpretasi Mann–Whitney U">
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <strong>Yang diuji:</strong> Mann–Whitney U membandingkan{" "}
                  <strong>distribusi peringkat</strong> waktu pesan kedua kelompok (bukan langsung
                  menguji median; median dan IQR ditampilkan sebagai ringkasan).
                </li>
                <li>
                  <strong>Arti Rank-Biserial (r):</strong>{" "}
                  {mw.effect_size >= 0 ? (
                    <>
                      Nilai positif ({formatDecimal(mw.effect_size, 4)}) berarti booking yang
                      dibatalkan cenderung dipesan lebih jauh hari; makin jauh dari 0, makin kuat
                      perbedaannya.
                    </>
                  ) : (
                    <>
                      Nilai negatif ({formatDecimal(mw.effect_size, 4)}) berarti booking yang
                      dibatalkan cenderung dipesan lebih dekat hari-H; makin jauh dari 0, makin
                      kuat perbedaannya.
                    </>
                  )}
                </li>
                <li>
                  <strong>Batasan:</strong> Hasil bersifat{" "}
                  <strong>asosiasi observasional</strong> (bukan bukti sebab-akibat), dan{" "}
                  <em>p-value</em> belum dikoreksi untuk pengujian berganda.
                </li>
              </ul>
            </MethodologyNote>
          </>
        )}
      </CardContent>
    </Card>
  );
}
