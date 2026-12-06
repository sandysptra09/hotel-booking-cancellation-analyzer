"use client";

import React from "react";
import { Database, ShieldAlert } from "lucide-react";
import { ExportButtons } from "@/components/shared/export-buttons";
import { MethodologyNote, PageHeader } from "@/components/shared/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSharedFilters } from "@/contexts/filter-context";
import {
  DatasetMetadataPanel,
  DatasetPreviewPanel,
  useDatasetPageQuery,
} from "@/features/dataset";

export default function DatasetExplorerPage() {
  const { filters } = useSharedFilters();
  const pageQuery = useDatasetPageQuery(filters, 1, 25);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eksplorasi Dataset & Metadata"
        description="Inspeksi baris data terpaginasi sesuai filter aktif serta ringkasan skema, missing values, duplikasi, dan kolom outcome leakage."
        sampleSize={pageQuery.data?.sample_size}
        actions={<ExportButtons report="eksplorasi-dataset" filters={filters} slow />}
      />

      <Tabs defaultValue="preview" className="space-y-4">
        <TabsList className="flex flex-col h-auto w-full sm:inline-flex sm:flex-row sm:w-fit">
          <TabsTrigger
            value="preview"
            className="gap-2 w-full sm:w-auto whitespace-normal text-center h-auto py-1.5 sm:whitespace-nowrap"
          >
            <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
            Pratinjau Data Terpaginasi
          </TabsTrigger>
          <TabsTrigger
            value="metadata"
            className="gap-2 w-full sm:w-auto whitespace-normal text-center h-auto py-1.5 sm:whitespace-nowrap"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            Skema, Missingness &amp; Kualitas Data
          </TabsTrigger>
        </TabsList>

        <TabsContent value="preview">
          <DatasetPreviewPanel />
        </TabsContent>

        <TabsContent value="metadata">
          <DatasetMetadataPanel />
        </TabsContent>
      </Tabs>

      <MethodologyNote>
        Dataset mentah tidak pernah dimodifikasi atau dikirim sekaligus ke browser.
        Seluruh paginasi dan metadata bersumber langsung dari endpoint backend{" "}
        <code>/api/v1/dataset</code> dan <code>/api/v1/dataset/metadata</code>.
      </MethodologyNote>
    </div>
  );
}
