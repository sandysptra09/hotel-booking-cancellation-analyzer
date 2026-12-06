"""Report export endpoint: GET /api/v1/export/{report}?format=xlsx|pdf."""

from __future__ import annotations

from enum import Enum
from typing import Annotated

import pandas as pd
from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import Response

from app.api.dependencies import get_dataset, parse_filters
from app.reports import builders
from app.reports.render import file_name, render_pdf, render_xlsx
from app.services.filters import FilterParams

router = APIRouter()


class ReportName(str, Enum):
    ringkasan = "ringkasan"
    insight = "insight"
    probabilitas = "probabilitas"
    uji_hipotesis = "uji-hipotesis"
    analisis_lead_time = "analisis-lead-time"
    kalkulator_risiko = "kalkulator-risiko"
    eksplorasi_dataset = "eksplorasi-dataset"


class ExportFormat(str, Enum):
    xlsx = "xlsx"
    pdf = "pdf"


MEDIA_TYPES = {
    ExportFormat.xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ExportFormat.pdf: "application/pdf",
}


@router.get("/export/{report}")
def export_report(
    request: Request,
    report: ReportName,
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    filters: Annotated[FilterParams, Depends(parse_filters)],
    format: Annotated[ExportFormat, Query()],
    confidence_level: Annotated[float, Query(ge=0.8, le=0.999)] = 0.95,
    lead_time: Annotated[int | None, Query(ge=0, le=1500)] = None,
) -> Response:
    """Build the report for one dashboard page and return it as a file download."""
    match report:
        case ReportName.ringkasan:
            content = builders.build_overview(df, filters)
        case ReportName.insight:
            content = builders.build_insights(df)
        case ReportName.probabilitas:
            content = builders.build_probability(df, filters, confidence_level)
        case ReportName.uji_hipotesis:
            content = builders.build_hypothesis(df, filters)
        case ReportName.analisis_lead_time:
            content = builders.build_lead_time(df, filters)
        case ReportName.kalkulator_risiko:
            content = builders.build_risk(df, filters, lead_time)
        case ReportName.eksplorasi_dataset:
            content = builders.build_dataset(request, df, filters)

    body = render_xlsx(content) if format is ExportFormat.xlsx else render_pdf(content)
    return Response(
        content=body,
        media_type=MEDIA_TYPES[format],
        headers={"Content-Disposition": f'attachment; filename="{file_name(content, format.value)}"'},
    )
