"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

export type UIMode = "simple" | "statistical";

interface UIModeContextValue {
  mode: UIMode;
  isSimple: boolean;
  toggleMode: () => void;
  setMode: (m: UIMode) => void;
}

const UIModeContext = createContext<UIModeContextValue | null>(null);

export function UIModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<UIMode>("simple");

  const setMode = useCallback((m: UIMode) => setModeState(m), []);

  const toggleMode = useCallback(
    () => setModeState((prev) => (prev === "simple" ? "statistical" : "simple")),
    []
  );

  const value = useMemo<UIModeContextValue>(
    () => ({ mode, isSimple: mode === "simple", toggleMode, setMode }),
    [mode, toggleMode, setMode]
  );

  return <UIModeContext.Provider value={value}>{children}</UIModeContext.Provider>;
}

export function useUIMode(): UIModeContextValue {
  const ctx = useContext(UIModeContext);
  if (!ctx) {
    throw new Error("useUIMode harus digunakan di dalam UIModeProvider.");
  }
  return ctx;
}
