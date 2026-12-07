import type { Metadata } from "next";
import { InsightsPanel } from "@/features/insights/components/insights-panel";

export const metadata: Metadata = {
  title: "Insight Utama",
  description:
    "Temuan utama pola pembatalan reservasi hotel dalam bahasa sederhana berbasis data historis.",
};

export default function InsightPage() {
  return <InsightsPanel />;
}
