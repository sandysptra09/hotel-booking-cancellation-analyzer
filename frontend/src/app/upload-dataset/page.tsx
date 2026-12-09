import type { Metadata } from "next";
import { CustomDatasetPanel } from "@/features/custom-dataset/components/custom-dataset-panel";

export const metadata: Metadata = {
  title: "Analisis Data Sendiri",
  description:
    "Unduh template dataset baku (6 kolom) dan unggah data reservasi hotel Anda sendiri untuk analisis statistik otomatis.",
};

export default function UploadDatasetPage() {
  return <CustomDatasetPanel />;
}
