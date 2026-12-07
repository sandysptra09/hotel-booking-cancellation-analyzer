import type { Metadata } from "next";
import { AboutPanel } from "@/features/about/components/about-panel";

export const metadata: Metadata = {
  title: "Tentang & Tim",
  description:
    "Profil kelompok Antek antek Mahesa (RPL 5A), dosen pengampu, hak cipta, dan atribusi dataset.",
};

export default function AboutPage() {
  return <AboutPanel />;
}
