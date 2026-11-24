"use client";

import React, { useState } from "react";
import { FlaskConical, Layers } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { IsCanceledIgnoredNotice } from "@/components/shared/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSharedFilters } from "@/contexts/filter-context";
import {
  ChiSquarePanel,
  SensitivityPanel,
  useChiSquareQuery,
} from "@/features/hypothesis";

export default function HypothesisTestingPage() {
  const { filters } = useSharedFilters();
  const [variable, setVariable] = useState<string>("hotel");
  const chiQuery = useChiSquareQuery(variable, filters);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Uji Hipotesis & Analisis Sensitivitas"
        description="Pengujian independensi kategorikal (Chi-Square & Cramér's V) serta perbandingan sensitivitas terhadap duplikasi baris persis."
        sampleSize={chiQuery.data?.sample_size}
        excludedMissingCount={chiQuery.data?.excluded_missing_count}
      />

      <IsCanceledIgnoredNotice isCanceledValue={filters.is_canceled} />

      <Tabs defaultValue="chi-square" className="space-y-4">
        <TabsList>
          <TabsTrigger value="chi-square" className="gap-2">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Uji Independensi Chi-Square
          </TabsTrigger>
          <TabsTrigger value="sensitivity" className="gap-2">
            <Layers className="h-4 w-4" aria-hidden="true" />
            Analisis Sensitivitas Duplikasi
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chi-square">
          <ChiSquarePanel variable={variable} onVariableChange={setVariable} />
        </TabsContent>

        <TabsContent value="sensitivity">
          <SensitivityPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
