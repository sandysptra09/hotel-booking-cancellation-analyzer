"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Filter, RotateCcw } from "lucide-react";
import { useSharedFilters } from "@/contexts/filter-context";
import { useUIMode } from "@/contexts/ui-mode-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL_VALUE = "__ALL__";

const CUSTOMER_TYPES = ["Transient", "Transient-Party", "Contract", "Group"];
const DEPOSIT_TYPES = ["No Deposit", "Non Refund", "Refundable"];
const MARKET_SEGMENTS = [
  "Online TA",
  "Offline TA/TO",
  "Groups",
  "Direct",
  "Corporate",
  "Complementary",
  "Aviation",
  "Undefined",
];

export function FilterBar() {
  const {
    filters,
    validationError,
    activeFilterCount,
    setFilters,
    updateFilter,
    resetFilters,
  } = useSharedFilters();

  const { isSimple } = useUIMode();
  const [expanded, setExpanded] = useState(false);

  const [leadMinInput, setLeadMinInput] = useState<string>(
    filters.lead_time_min !== undefined ? String(filters.lead_time_min) : ""
  );
  const [leadMaxInput, setLeadMaxInput] = useState<string>(
    filters.lead_time_max !== undefined ? String(filters.lead_time_max) : ""
  );

  const handleApplyLeadTime = () => {
    const minVal =
      leadMinInput.trim() === "" ? undefined : Number.parseInt(leadMinInput, 10);
    const maxVal =
      leadMaxInput.trim() === "" ? undefined : Number.parseInt(leadMaxInput, 10);

    setFilters({
      ...filters,
      lead_time_min: Number.isNaN(minVal) ? undefined : minVal,
      lead_time_max: Number.isNaN(maxVal) ? undefined : maxVal,
    });
  };

  const handleReset = () => {
    setLeadMinInput("");
    setLeadMaxInput("");
    resetFilters();
    setExpanded(false);
  };

  // Mode Sederhana: hanya tampilkan dropdown hotel + tombol filter lanjutan
  if (isSimple) {
    return (
      <Card className="bg-card/80">
        <CardContent className="p-3.5 sm:p-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <div className="flex items-center justify-between gap-2 sm:justify-start shrink-0">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="text-sm font-semibold">Filter</span>
                {activeFilterCount > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {activeFilterCount} aktif
                  </Badge>
                )}
              </div>
              {activeFilterCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  className="h-8 gap-1 text-xs sm:hidden"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Atur ulang
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3">
              {/* Hotel dropdown — selalu tampil di mode sederhana */}
              <div className="sm:min-w-[180px]">
                <Select
                  value={filters.hotel ?? ALL_VALUE}
                  onValueChange={(val) =>
                    updateFilter("hotel", !val || val === ALL_VALUE ? undefined : val)
                  }
                >
                  <SelectTrigger aria-label="Pilih jenis hotel" className="h-9 w-full text-xs">
                    <SelectValue>
                      {filters.hotel ?? "Semua Hotel"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>Semua Hotel</SelectItem>
                    <SelectItem value="City Hotel">City Hotel</SelectItem>
                    <SelectItem value="Resort Hotel">Resort Hotel</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Tombol Filter Lanjutan */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setExpanded((p) => !p)}
                className="h-9 w-full sm:w-auto gap-1.5 text-xs justify-center"
                aria-expanded={expanded}
              >
                {expanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                Filter lanjutan
              </Button>
            </div>

            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="hidden sm:inline-flex h-9 gap-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Atur ulang
              </Button>
            )}
          </div>

          {/* Panel filter lanjutan (dilipat) */}
          {expanded && (
            <div className="mt-3.5 pt-3.5 border-t grid grid-cols-2 items-end gap-3 lg:grid-cols-5">
              <div className="space-y-1">
                <span className="block text-xs font-medium">Status Pembatalan</span>
                <Select
                  value={
                    filters.is_canceled !== undefined
                      ? String(filters.is_canceled)
                      : ALL_VALUE
                  }
                  onValueChange={(val) =>
                    updateFilter(
                      "is_canceled",
                      val === ALL_VALUE ? undefined : (Number(val) as 0 | 1)
                    )
                  }
                >
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue>
                      {filters.is_canceled === 1
                        ? "Dibatalkan"
                        : filters.is_canceled === 0
                          ? "Tidak Dibatalkan"
                          : "Semua Status"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>Semua Status</SelectItem>
                    <SelectItem value="1">Dibatalkan</SelectItem>
                    <SelectItem value="0">Tidak Dibatalkan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-medium">Tipe Pelanggan</span>
                <Select
                  value={filters.customer_type ?? ALL_VALUE}
                  onValueChange={(val) =>
                    updateFilter(
                      "customer_type",
                      !val || val === ALL_VALUE ? undefined : val
                    )
                  }
                >
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue>
                      {filters.customer_type ?? "Semua Tipe"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>Semua Tipe</SelectItem>
                    {CUSTOMER_TYPES.map((ct) => (
                      <SelectItem key={ct} value={ct}>
                        {ct}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-medium">Tipe Deposit</span>
                <Select
                  value={filters.deposit_type ?? ALL_VALUE}
                  onValueChange={(val) =>
                    updateFilter(
                      "deposit_type",
                      !val || val === ALL_VALUE ? undefined : val
                    )
                  }
                >
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue>
                      {filters.deposit_type ?? "Semua Deposit"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>Semua Deposit</SelectItem>
                    {DEPOSIT_TYPES.map((dt) => (
                      <SelectItem key={dt} value={dt}>
                        {dt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-medium">Segmen Pasar</span>
                <Select
                  value={filters.market_segment ?? ALL_VALUE}
                  onValueChange={(val) =>
                    updateFilter(
                      "market_segment",
                      !val || val === ALL_VALUE ? undefined : val
                    )
                  }
                >
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue>
                      {filters.market_segment ?? "Semua Segmen"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>Semua Segmen</SelectItem>
                    {MARKET_SEGMENTS.map((ms) => (
                      <SelectItem key={ms} value={ms}>
                        {ms}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-2 lg:col-span-1 space-y-1">
                <span className="block text-xs font-medium">Rentang Lead Time (hari)</span>
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="filter-lead-min-s" className="sr-only">
                    lead_time minimum
                  </Label>
                  <Input
                    id="filter-lead-min-s"
                    type="number"
                    min={0}
                    placeholder="Min"
                    value={leadMinInput}
                    onChange={(e) => setLeadMinInput(e.target.value)}
                    onBlur={handleApplyLeadTime}
                    onKeyDown={(e) => e.key === "Enter" && handleApplyLeadTime()}
                    className="h-9 text-xs"
                  />
                  <Label htmlFor="filter-lead-max-s" className="sr-only">
                    lead_time maksimum
                  </Label>
                  <Input
                    id="filter-lead-max-s"
                    type="number"
                    min={0}
                    placeholder="Maks"
                    value={leadMaxInput}
                    onChange={(e) => setLeadMaxInput(e.target.value)}
                    onBlur={handleApplyLeadTime}
                    onKeyDown={(e) => e.key === "Enter" && handleApplyLeadTime()}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {validationError && (
            <p className="text-xs font-medium text-destructive mt-3" role="alert">
              Validasi filter: {validationError}
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  // Mode Statistik: tampilan filter lengkap (sama seperti sebelumnya)
  return (
    <Card className="bg-card/80">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-sm font-semibold">Filter Populasi Analisis</span>
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {activeFilterCount} filter aktif
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={activeFilterCount === 0 && !leadMinInput && !leadMaxInput}
            className="h-8 gap-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Atur Ulang Filter
          </Button>
        </div>

        <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-6">
          <div className="space-y-1">
            <span id="filter-hotel-label" className="block text-xs font-medium">
              Jenis Hotel (<code>hotel</code>)
            </span>
            <Select
              value={filters.hotel ?? ALL_VALUE}
              onValueChange={(val) =>
                updateFilter("hotel", !val || val === ALL_VALUE ? undefined : val)
              }
            >
              <SelectTrigger
                id="filter-hotel"
                aria-labelledby="filter-hotel-label"
                className="h-9 w-full text-xs"
              >
                <SelectValue>
                  {filters.hotel ?? "Semua Hotel"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Semua Hotel</SelectItem>
                <SelectItem value="City Hotel">City Hotel</SelectItem>
                <SelectItem value="Resort Hotel">Resort Hotel</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span id="filter-canceled-label" className="block text-xs font-medium">
              Status (<code>is_canceled</code>)
            </span>
            <Select
              value={
                filters.is_canceled !== undefined
                  ? String(filters.is_canceled)
                  : ALL_VALUE
              }
              onValueChange={(val) =>
                updateFilter(
                  "is_canceled",
                  val === ALL_VALUE ? undefined : (Number(val) as 0 | 1)
                )
              }
            >
              <SelectTrigger
                id="filter-canceled"
                aria-labelledby="filter-canceled-label"
                className="h-9 w-full text-xs"
              >
                <SelectValue>
                  {filters.is_canceled === 1
                    ? "Dibatalkan (1)"
                    : filters.is_canceled === 0
                      ? "Tidak Dibatalkan (0)"
                      : "Semua Status (0 & 1)"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Semua Status (0 &amp; 1)</SelectItem>
                <SelectItem value="1">Dibatalkan (1)</SelectItem>
                <SelectItem value="0">Tidak Dibatalkan (0)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span id="filter-customer-label" className="block text-xs font-medium">
              Tipe Pelanggan (<code>customer_type</code>)
            </span>
            <Select
              value={filters.customer_type ?? ALL_VALUE}
              onValueChange={(val) =>
                updateFilter(
                  "customer_type",
                  !val || val === ALL_VALUE ? undefined : val
                )
              }
            >
              <SelectTrigger
                id="filter-customer"
                aria-labelledby="filter-customer-label"
                className="h-9 w-full text-xs"
              >
                <SelectValue>
                  {filters.customer_type ?? "Semua Tipe"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Semua Tipe</SelectItem>
                {CUSTOMER_TYPES.map((ct) => (
                  <SelectItem key={ct} value={ct}>
                    {ct}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span id="filter-deposit-label" className="block text-xs font-medium">
              Tipe Deposit (<code>deposit_type</code>)
            </span>
            <Select
              value={filters.deposit_type ?? ALL_VALUE}
              onValueChange={(val) =>
                updateFilter(
                  "deposit_type",
                  !val || val === ALL_VALUE ? undefined : val
                )
              }
            >
              <SelectTrigger
                id="filter-deposit"
                aria-labelledby="filter-deposit-label"
                className="h-9 w-full text-xs"
              >
                <SelectValue>
                  {filters.deposit_type ?? "Semua Deposit"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Semua Deposit</SelectItem>
                {DEPOSIT_TYPES.map((dt) => (
                  <SelectItem key={dt} value={dt}>
                    {dt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span id="filter-segment-label" className="block text-xs font-medium">
              Segmen Pasar (<code>market_segment</code>)
            </span>
            <Select
              value={filters.market_segment ?? ALL_VALUE}
              onValueChange={(val) =>
                updateFilter(
                  "market_segment",
                  !val || val === ALL_VALUE ? undefined : val
                )
              }
            >
              <SelectTrigger
                id="filter-segment"
                aria-labelledby="filter-segment-label"
                className="h-9 w-full text-xs"
              >
                <SelectValue>
                  {filters.market_segment ?? "Semua Segmen"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Semua Segmen</SelectItem>
                {MARKET_SEGMENTS.map((ms) => (
                  <SelectItem key={ms} value={ms}>
                    {ms}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span className="block text-xs font-medium">
              Rentang <code>lead_time</code> (hari)
            </span>
            <div className="flex items-center gap-1.5">
              <Label htmlFor="filter-lead-min" className="sr-only">
                lead_time minimum (hari)
              </Label>
              <Input
                id="filter-lead-min"
                type="number"
                min={0}
                placeholder="Min"
                value={leadMinInput}
                onChange={(e) => setLeadMinInput(e.target.value)}
                onBlur={handleApplyLeadTime}
                onKeyDown={(e) => e.key === "Enter" && handleApplyLeadTime()}
                className="h-9 text-xs"
              />
              <Label htmlFor="filter-lead-max" className="sr-only">
                lead_time maksimum (hari)
              </Label>
              <Input
                id="filter-lead-max"
                type="number"
                min={0}
                placeholder="Maks"
                value={leadMaxInput}
                onChange={(e) => setLeadMaxInput(e.target.value)}
                onBlur={handleApplyLeadTime}
                onKeyDown={(e) => e.key === "Enter" && handleApplyLeadTime()}
                className="h-9 text-xs"
              />
            </div>
          </div>
        </div>

        {validationError && (
          <p className="text-xs font-medium text-destructive" role="alert">
            Validasi filter: {validationError}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
