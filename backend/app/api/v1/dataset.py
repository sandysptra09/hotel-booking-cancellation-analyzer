"""Dataset pagination and metadata endpoints (/api/v1/dataset*)."""

from __future__ import annotations

import json
import math
from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Depends, Query, Request

from app.api.dependencies import (
    apply_safe_filters,
    get_dataset,
    parse_filters,
    utc_now,
)
from app.data.loader import LEAKAGE_COLUMNS
from app.schemas.responses import DatasetMetadataResponse, DatasetPageResponse
from app.services.descriptive import summarize_anomalies
from app.services.filters import FilterParams

router = APIRouter()


@router.get("/dataset", response_model=DatasetPageResponse)
def get_dataset_page(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    filters: Annotated[FilterParams, Depends(parse_filters)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 25,
) -> dict[str, Any]:
    filtered, applied = apply_safe_filters(df, filters, allow_is_canceled=True)
    total_records = int(len(filtered))
    total_pages = math.ceil(total_records / page_size) if total_records > 0 else 0

    start = (page - 1) * page_size
    end = start + page_size
    page_df = filtered.iloc[start:end].copy()
    records = json.loads(page_df.to_json(orient="records"))

    return {
        "sample_size": total_records,
        "excluded_missing_count": 0,
        "filters_applied": applied,
        "generated_at": utc_now(),
        "data": {
            "items": records,
            "page": page,
            "page_size": page_size,
            "total_records": total_records,
            "total_pages": total_pages,
        },
    }


@router.get("/dataset/metadata", response_model=DatasetMetadataResponse)
def get_dataset_metadata(
    request: Request,
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
) -> dict[str, Any]:
    row_count = int(len(df))
    columns_meta = []
    for col in df.columns:
        missing_count = int(df[col].isna().sum())
        non_missing = row_count - missing_count
        columns_meta.append(
            {
                "name": str(col),
                "dtype": str(df[col].dtype),
                "non_missing_count": non_missing,
                "missing_count": missing_count,
                "missing_pct": (
                    round((missing_count / row_count) * 100.0, 4) if row_count else 0.0
                ),
                "is_leakage": col in LEAKAGE_COLUMNS,
            }
        )

    manifest = getattr(request.app.state, "manifest", None)
    return {
        "sample_size": row_count,
        "excluded_missing_count": 0,
        "filters_applied": {},
        "generated_at": utc_now(),
        "data": {
            "row_count": row_count,
            "column_count": int(len(df.columns)),
            "columns": columns_meta,
            "anomalies": summarize_anomalies(df),
            "manifest": manifest,
        },
    }
