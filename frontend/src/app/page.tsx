import type { Metadata } from "next";
import { OverviewPanel } from "@/features/overview";

export const metadata: Metadata = {
  title: "Ringkasan Dashboard",
  description:
    "Ringkasan pola pembatalan reservasi hotel, perbandingan jenis hotel, dan indikator kualitas data.",
};

export default function DashboardOverviewPage() {
  return <OverviewPanel />;
}
