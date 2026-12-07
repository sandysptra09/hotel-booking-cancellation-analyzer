import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Analisis Lead Time",
  description:
    "Distribusi waktu tunggu pemesanan (lead time) dan perbandingan non-parametrik Mann–Whitney U.",
};

export default function LeadTimeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
