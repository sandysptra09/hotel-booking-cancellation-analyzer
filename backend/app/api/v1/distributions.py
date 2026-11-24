"""Distribution summaries endpoint (/api/v1/distributions)."""

from __future__ import annotations

from enum import Enum
from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Depends, Query

from app.api.dependencies import (
    apply_safe_filters,
    get_dataset,
    parse_filters,
    utc_now,
)
from app.schemas.responses import DistributionResponse
from app.services.descriptive import (
    compute_numeric_histogram,
    summarize_categorical,
    summarize_numeric,
)
from app.services.filters import FilterParams

router = APIRouter()


class DistributionVariable(str, Enum):
    lead_time = "lead_time"
    hotel = "hotel"
    customer_type = "customer_type"
    deposit_type = "deposit_type"
    market_segment = "market_segment"
    adr = "adr"
    total_of_special_requests = "total_of_special_requests"


@router.get("/distributions", response_model=DistributionResponse)
def get_distributions(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    filters: Annotated[FilterParams, Depends(parse_filters)],
    variable: Annotated[DistributionVariable, Query()],
    bins: Annotated[int, Query(ge=5, le=100)] = 20,
) -> dict[str, Any]:
    filtered, applied = apply_safe_filters(df, filters, allow_is_canceled=True)
    col = variable.value

    if col in {"lead_time", "adr", "total_of_special_requests"}:
        num_summary = summarize_numeric(filtered[col], col)
        hist_bins = compute_numeric_histogram(filtered[col], bins=bins)
        return {
            "sample_size": num_summary["sample_size"],
            "excluded_missing_count": num_summary["missing_count"],
            "filters_applied": applied,
            "generated_at": utc_now(),
            "data": {
                "variable": col,
                "kind": "numeric",
                "numeric_summary": num_summary,
                "bins": hist_bins,
                "categories": None,
            },
        }

    cat_summary = summarize_categorical(filtered[col], col)
    return {
        "sample_size": cat_summary["sample_size"],
        "excluded_missing_count": cat_summary["missing_count"],
        "filters_applied": applied,
        "generated_at": utc_now(),
        "data": {
            "variable": col,
            "kind": "categorical",
            "numeric_summary": None,
            "bins": None,
            "categories": cat_summary["categories"],
        },
    }
