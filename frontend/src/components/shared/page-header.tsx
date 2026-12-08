import React from "react";
import { BookOpen } from "lucide-react";
import { InfoTooltip } from "@/components/shared/info-tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function PageHeader({
  title,
  description,
  sampleSize,
  excludedMissingCount,
  actions,
}: {
  title: string;
  description: string;
  sampleSize?: number;
  excludedMissingCount?: number;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground max-w-3xl">{description}</p>
      </div>
      <div className="flex flex-col items-start gap-2 shrink-0 md:items-end">
      {actions}
      {sampleSize !== undefined && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Badge variant="secondary" className="text-xs font-medium">
            Ukuran Sampel (n) = {new Intl.NumberFormat("id-ID").format(sampleSize)}
          </Badge>
          {excludedMissingCount !== undefined && excludedMissingCount > 0 && (
            <Badge variant="outline" className="text-xs">
              Missing dikecualikan: {new Intl.NumberFormat("id-ID").format(excludedMissingCount)}
            </Badge>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

export const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: "var(--popover)",
  color: "var(--popover-foreground)",
  border: "1px solid var(--border)",
  borderRadius: "10px",
  boxShadow: "0 6px 18px rgba(0, 0, 0, 0.08)",
  fontSize: "12px",
  padding: "8px 12px",
};

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  tooltip,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon?: React.ReactNode;
  tooltip?: string;
}) {
  return (
    <Card className="hover:shadow-md transition-shadow duration-200">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <span>{title}</span>
          {tooltip && <InfoTooltip content={tooltip} label={`Penjelasan ${title}`} />}
        </CardTitle>
        {icon && (
          <div className="rounded-lg bg-muted p-1.5 text-foreground shrink-0">
            {icon}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight tabular-nums">{value}</div>
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function MethodologyNote({
  title = "Catatan Metodologi & Interpretasi",
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <Alert>
      <BookOpen className="h-4 w-4" aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="text-xs leading-relaxed text-muted-foreground mt-1">
        {children}
      </AlertDescription>
    </Alert>
  );
}
