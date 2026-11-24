"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { SharedFiltersSchema } from "@/lib/schemas/api";
import type { SharedFilters } from "@/types/api";

interface FilterContextValue {
  filters: SharedFilters;
  validationError: string | null;
  activeFilterCount: number;
  setFilters: (next: SharedFilters) => void;
  updateFilter: <K extends keyof SharedFilters>(
    key: K,
    value: SharedFilters[K]
  ) => void;
  resetFilters: () => void;
}

const FilterContext = createContext<FilterContextValue | null>(null);

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [filters, setFiltersState] = useState<SharedFilters>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  const setFilters = useCallback((next: SharedFilters) => {
    const cleaned: SharedFilters = { ...next };
    for (const key of Object.keys(cleaned) as Array<keyof SharedFilters>) {
      if (cleaned[key] === undefined || cleaned[key] === "") {
        delete cleaned[key];
      }
    }
    const parsed = SharedFiltersSchema.safeParse(cleaned);
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message || "Parameter filter tidak valid."
      );
      return;
    }
    setValidationError(null);
    setFiltersState(parsed.data);
  }, []);

  const updateFilter = useCallback(
    <K extends keyof SharedFilters>(key: K, value: SharedFilters[K]) => {
      setFilters({ ...filters, [key]: value });
    },
    [filters, setFilters]
  );

  const resetFilters = useCallback(() => {
    setValidationError(null);
    setFiltersState({});
  }, []);

  const activeFilterCount = useMemo(
    () => Object.values(filters).filter((v) => v !== undefined).length,
    [filters]
  );

  const value = useMemo(
    () => ({
      filters,
      validationError,
      activeFilterCount,
      setFilters,
      updateFilter,
      resetFilters,
    }),
    [filters, validationError, activeFilterCount, setFilters, updateFilter, resetFilters]
  );

  return (
    <FilterContext.Provider value={value}>{children}</FilterContext.Provider>
  );
}

export function useSharedFilters(): FilterContextValue {
  const ctx = useContext(FilterContext);
  if (!ctx) {
    throw new Error("useSharedFilters harus digunakan di dalam FilterProvider.");
  }
  return ctx;
}
