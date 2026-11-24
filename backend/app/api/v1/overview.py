"""Overview endpoint (/api/v1/overview)."""

from __future__ import annotations

from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Depends

from app.api.dependencies import (
    apply_safe_filters,
    get_dataset,
    parse_filters,
    utc_now,
)
from app.schemas.responses import OverviewResponse
from app.services.descriptive import compute_arrival_date_bounds, summarize_anomalies
from app.services.filters import FilterParams

router = APIRouter()


@router.get("/overview", response_model=OverviewResponse)
def get_overview(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    filters: Annotated[FilterParams, Depends(parse_filters)],
) -> dict[str, Any]:
    filtered, applied = apply_safe_filters(df, filters, allow_is_canceled=True)
    total = int(len(filtered))
    canceled = int((filtered["is_canceled"] == 1).sum()) if total else 0
    not_canceled = total - canceled
    rate = float(canceled / total) if total > 0 else 0.0

    hotel_breakdown = []
    if total > 0:
        for hotel_name, grp in filtered.groupby("hotel", observed=True):
            h_total = int(len(grp))
            h_canceled = int((grp["is_canceled"] == 1).sum())
            hotel_breakdown.append(
                {
                    "hotel": str(hotel_name),
                    "total_bookings": h_total,
                    "canceled_bookings": h_canceled,
                    "not_canceled_bookings": h_total - h_canceled,
                    "cancellation_rate": float(h_canceled / h_total) if h_total else 0.0,
                }
            )
        hotel_breakdown.sort(key=lambda x: x["total_bookings"], reverse=True)

    date_min, date_max = compute_arrival_date_bounds(filtered)
    return {
        "sample_size": total,
        "excluded_missing_count": 0,
        "filters_applied": applied,
        "generated_at": utc_now(),
        "data": {
            "total_bookings": total,
            "canceled_bookings": canceled,
            "not_canceled_bookings": not_canceled,
            "cancellation_rate": rate,
            "hotel_breakdown": hotel_breakdown,
            "arrival_date_min": date_min,
            "arrival_date_max": date_max,
            "anomalies": summarize_anomalies(filtered),
        },
    }
