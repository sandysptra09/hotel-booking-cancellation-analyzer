"""Shared FastAPI dependencies, query enums, and filter helpers."""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Annotated, Any

import pandas as pd
from fastapi import HTTPException, Query, Request

from app.services.filters import FilterParams, FilterValidationError, apply_filters

MULTIPLE_TESTING_NOTE = (
    "Nilai p (p-value) yang dilaporkan secara default belum disesuaikan untuk pengujian "
    "berganda. Koreksi Holm global tidak diterapkan otomatis pada kueri ad-hoc; "
    "tafsirkan perbandingan eksploratori dengan hati-hati."
)


class GroupByVariable(str, Enum):
    hotel = "hotel"
    customer_type = "customer_type"
    deposit_type = "deposit_type"
    market_segment = "market_segment"


def utc_now() -> str:
    """Return current UTC ISO-8601 timestamp."""
    return datetime.now(timezone.utc).isoformat()


def get_dataset(request: Request) -> pd.DataFrame:
    """Retrieve loaded DataFrame from app state."""
    df = getattr(request.app.state, "dataset", None)
    if df is None:
        raise HTTPException(status_code=500, detail="Dataset is not loaded.")
    return df


def parse_filters(
    hotel: Annotated[str | None, Query()] = None,
    is_canceled: Annotated[int | None, Query()] = None,
    customer_type: Annotated[str | None, Query()] = None,
    deposit_type: Annotated[str | None, Query()] = None,
    market_segment: Annotated[str | None, Query()] = None,
    lead_time_min: Annotated[int | None, Query(ge=0)] = None,
    lead_time_max: Annotated[int | None, Query(ge=0)] = None,
) -> FilterParams:
    """Parse shared filter query parameters."""
    return FilterParams(
        hotel=hotel,
        is_canceled=is_canceled,
        customer_type=customer_type,
        deposit_type=deposit_type,
        market_segment=market_segment,
        lead_time_min=lead_time_min,
        lead_time_max=lead_time_max,
    )


def apply_safe_filters(
    df: pd.DataFrame,
    filters: FilterParams,
    *,
    allow_is_canceled: bool,
) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Apply shared filters and convert FilterValidationError into HTTP 400."""
    try:
        return apply_filters(df, filters, allow_is_canceled=allow_is_canceled)
    except FilterValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
