import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Uji Hipotesis",
  description:
    "Uji independensi Chi-Square, Cramér's V, dan analisis sensitivitas duplikasi data.",
};

export default function HypothesisLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
