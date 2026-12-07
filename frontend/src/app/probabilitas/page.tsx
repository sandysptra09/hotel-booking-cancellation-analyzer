import type { Metadata } from "next";
import { ProbabilityPanel } from "@/features/probability";

export const metadata: Metadata = {
  title: "Analisis Probabilitas",
  description:
    "Estimasi probabilitas pembatalan empiris P(C), P(C | G), dan Wilson Confidence Interval.",
};

export default function ProbabilityAnalysisPage() {
  return <ProbabilityPanel />;
}
