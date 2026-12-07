import type { Metadata } from "next";
import { RiskCalculatorPanel } from "@/features/risk/components/risk-calculator-panel";

export const metadata: Metadata = {
  title: "Kalkulator Risiko",
  description:
    "Simulasi peluang pembatalan empiris berdasarkan profil reservasi hotel historis.",
};

export default function KalkulatorRisikoPage() {
  return <RiskCalculatorPanel />;
}
