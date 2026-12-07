"use client";

import React, { useState } from "react";
import { Calculator, Info } from "lucide-react";
import { ExportButtons } from "@/components/shared/export-buttons";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRiskCalculator } from "@/features/risk/hooks/use-risk-calculator";
import { formatInt, formatPercent } from "@/lib/utils/format";

const HOTELS = ["City Hotel", "Resort Hotel"];
const DEPOSIT_TYPES = ["No Deposit", "Non Refund", "Refundable"];
const MARKET_SEGMENTS = [
  "Online TA",
  "Offline TA/TO",
  "Groups",
  "Direct",
  "Corporate",
  "Complementary",
  "Aviation",
];

const ALL_VALUE = "__ALL__";

function riskColor(level: string) {
  if (level === "rendah") return "bg-emerald-100 text-emerald-800 border-emerald-300";
  if (level === "sedang") return "bg-amber-100 text-amber-800 border-amber-300";
  return "bg-rose-100 text-rose-800 border-rose-300";
}

function RiskMeter({ proportion }: { proportion: number }) {
  const pct = Math.min(100, Math.round(proportion * 100));
  const color =
    pct < 30 ? "bg-emerald-500" : pct < 50 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>0%</span>
        <span>Risiko Batal</span>
        <span>100%</span>
      </div>
      <div className="h-4 w-full rounded-full bg-muted overflow-hidden" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-emerald-700">Rendah (&lt;30%)</span>
        <span className="text-amber-700">Sedang (30–50%)</span>
        <span className="text-rose-700">Tinggi (&gt;50%)</span>
      </div>
    </div>
  );
}

export function RiskCalculatorPanel() {
  const [hotel, setHotel] = useState<string>(ALL_VALUE);
  const [leadTime, setLeadTime] = useState<number>(30);
  const [depositType, setDepositType] = useState<string>(ALL_VALUE);
  const [marketSegment, setMarketSegment] = useState<string>(ALL_VALUE);
  const [detailOpen, setDetailOpen] = useState(false);

  const { mutation, result } = useRiskCalculator();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      hotel: hotel === ALL_VALUE ? undefined : hotel,
      lead_time: leadTime,
      deposit_type: depositType === ALL_VALUE ? undefined : depositType,
      market_segment: marketSegment === ALL_VALUE ? undefined : marketSegment,
    });
  };

  const riskData = result?.data;
  // Export the profile that produced the visible result, not unsaved form edits.
  const submitted = mutation.variables;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kalkulator Risiko Pembatalan"
        description="Masukkan profil booking untuk melihat perkiraan peluang pembatalan berdasarkan data historis. Ini bukan prediksi, melainkan probabilitas bersyarat observasional."
        actions={
          <ExportButtons
            report="kalkulator-risiko"
            disabled={!riskData || !submitted}
            filters={{
              hotel: submitted?.hotel,
              deposit_type: submitted?.deposit_type,
              market_segment: submitted?.market_segment,
            }}
            extra={{ lead_time: submitted?.lead_time }}
          />
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calculator className="h-4 w-4 text-primary" />
              Profil Booking
            </CardTitle>
            <CardDescription>
              Pilih karakteristik booking yang ingin dievaluasi
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Jenis Hotel */}
              <div className="space-y-1.5">
                <Label htmlFor="risk-hotel">Jenis Hotel</Label>
                <Select value={hotel} onValueChange={(v) => v && setHotel(v)}>
                  <SelectTrigger id="risk-hotel" className="h-10 w-full">
                    <SelectValue>
                      {hotel === ALL_VALUE ? "Semua jenis hotel" : hotel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>Semua jenis hotel</SelectItem>
                    {HOTELS.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Lead Time Slider */}
              <div className="space-y-2">
                <Label htmlFor="risk-lead-time">
                  Waktu Pesan Sebelum Kedatangan:{" "}
                  <span className="font-bold text-primary">{leadTime} hari</span>
                </Label>
                <input
                  id="risk-lead-time"
                  type="range"
                  min={0}
                  max={600}
                  step={5}
                  value={leadTime}
                  onChange={(e) => setLeadTime(Number(e.target.value))}
                  className="w-full accent-primary"
                  aria-valuemin={0}
                  aria-valuemax={600}
                  aria-valuenow={leadTime}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>0 hari (hari ini)</span>
                  <span>300 hari</span>
                  <span>600+ hari</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Rentang pencarian: ±30 hari dari angka di atas ({Math.max(0, leadTime - 30)}–{leadTime + 30} hari)
                </p>
              </div>

              {/* Tipe Deposit & Segmen Pasar berdampingan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="risk-deposit">Tipe Deposit</Label>
                  <Select value={depositType} onValueChange={(v) => v && setDepositType(v)}>
                    <SelectTrigger id="risk-deposit" className="h-10 w-full">
                      <SelectValue>
                        {depositType === ALL_VALUE ? "Semua tipe deposit" : depositType}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_VALUE}>Semua tipe deposit</SelectItem>
                      {DEPOSIT_TYPES.map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="risk-segment">Segmen Pasar</Label>
                  <Select value={marketSegment} onValueChange={(v) => v && setMarketSegment(v)}>
                    <SelectTrigger id="risk-segment" className="h-10 w-full">
                      <SelectValue>
                        {marketSegment === ALL_VALUE ? "Semua segmen" : marketSegment}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_VALUE}>Semua segmen</SelectItem>
                      {MARKET_SEGMENTS.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={mutation.isPending}
              >
                {mutation.isPending ? "Menghitung..." : "Hitung peluang batal"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Hasil */}
        <div className="space-y-4">
          {mutation.isError && (
            <ErrorState error={mutation.error} onRetry={() => mutation.reset()} />
          )}

          {!riskData && !mutation.isPending && !mutation.isError && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-3">
                <Calculator className="h-10 w-10 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Isi form di kiri lalu klik &ldquo;Hitung peluang batal&rdquo; untuk melihat hasilnya.
                </p>
              </CardContent>
            </Card>
          )}

          {mutation.isPending && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <p className="text-sm text-muted-foreground animate-pulse">
                  Menghitung dari data historis...
                </p>
              </CardContent>
            </Card>
          )}

          {riskData && (
            <>
              {/* Kartu Risiko Utama */}
              <Card className={`border-2 ${riskColor(riskData.risk_level)}`}>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Risiko Pembatalan</span>
                    <Badge className={riskColor(riskData.risk_level)}>
                      {riskData.risk_badge}
                    </Badge>
                  </div>
                  <p className="text-6xl font-bold tabular-nums tracking-tight">
                    {formatPercent(riskData.proportion)}
                  </p>
                  <RiskMeter proportion={riskData.proportion} />

                  {riskData.low_sample_warning ? (
                    <Alert className="border-amber-300 bg-amber-50/70 text-amber-900">
                      <Info className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        {riskData.low_sample_warning}
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {riskData.plain_summary}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Detail Teknis (dilipat) */}
              <Card>
                <CardHeader
                  className="cursor-pointer select-none"
                  onClick={() => setDetailOpen((p) => !p)}
                  role="button"
                  aria-expanded={detailOpen}
                >
                  <CardTitle className="text-sm flex items-center justify-between">
                    <span>Detail teknis</span>
                    <span className="text-muted-foreground text-xs">
                      {detailOpen ? "Sembunyikan ▲" : "Tampilkan ▼"}
                    </span>
                  </CardTitle>
                </CardHeader>
                {detailOpen && (
                  <CardContent className="space-y-3 text-sm">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-md border p-3 space-y-0.5">
                        <p className="text-xs text-muted-foreground">Sampel historis (n)</p>
                        <p className="font-bold tabular-nums">{formatInt(riskData.trials)}</p>
                      </div>
                      <div className="rounded-md border p-3 space-y-0.5">
                        <p className="text-xs text-muted-foreground">Yang dibatalkan (k)</p>
                        <p className="font-bold tabular-nums">{formatInt(riskData.canceled)}</p>
                      </div>
                    </div>
                    {riskData.wilson_ci.available && (
                      <div className="rounded-md border p-3 space-y-0.5">
                        <p className="text-xs text-muted-foreground">Wilson 95% CI</p>
                        <p className="font-bold tabular-nums">
                          {formatPercent(riskData.wilson_ci.ci_lower)} –{" "}
                          {formatPercent(riskData.wilson_ci.ci_upper)}
                        </p>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {riskData.methodological_note}
                    </p>
                  </CardContent>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
