import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Eksplorasi Dataset",
  description:
    "Pratinjau data reservasi terfilter, skema kolom, missing value, dan catatan kualitas dataset.",
};

export default function DatasetExplorerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
