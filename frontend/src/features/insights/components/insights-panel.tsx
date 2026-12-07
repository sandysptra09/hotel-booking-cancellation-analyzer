"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ExportButtons } from "@/components/shared/export-buttons";
import { PageHeader } from "@/components/shared/page-header";
import { useInsightsQuery } from "@/features/insights/hooks/use-insights-query";

export function InsightsPanel() {
  const { data, isLoading, isError, error, refetch } = useInsightsQuery();

  if (isLoading) {
    return <LoadingState label="Memuat insight dari dataset..." />;
  }
  if (isError) {
    return <ErrorState error={error} onRetry={() => refetch()} />;
  }
  if (!data || data.data.insights.length === 0) {
    return <EmptyState title="Insight belum tersedia" description="Backend tidak menghasilkan insight dari dataset saat ini." />;
  }

  const insights = data.data.insights;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Insight Utama"
        description="Temuan penting dari data historis reservasi hotel dalam bahasa yang mudah dipahami. Semua angka dihitung langsung dari dataset oleh backend."
        sampleSize={data.sample_size}
        actions={<ExportButtons report="insight" />}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {insights.map((ins) => (
          <Card
            key={ins.id}
            className="flex flex-col border-t-2 border-t-primary/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary" className="text-xs">
                  {ins.category}
                </Badge>
                <span className="text-xs text-muted-foreground">{ins.stat_note}</span>
              </div>
              <CardTitle className="text-base leading-snug mt-2">{ins.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 space-y-3">
              <p className="text-4xl font-bold tracking-tight tabular-nums text-primary">
                {ins.value}
              </p>
              <CardDescription className="text-sm leading-relaxed">
                {ins.summary}
              </CardDescription>
            </CardContent>
            <CardFooter>
              <Link
                href={ins.detail_href}
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "w-full justify-between gap-2",
                })}
              >
                <span>Lihat detail teknis</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>

      <div className="rounded-md border bg-muted/50 p-4 text-xs text-muted-foreground">
        <p>
          <strong>Catatan:</strong> Semua angka adalah asosiasi observasional dari data
          historis (Jul 2015 – Agu 2017). Insight ini tidak membuktikan hubungan
          sebab-akibat dan tidak dapat digunakan sebagai dasar prediksi operasional.
        </p>
      </div>
    </div>
  );
}
