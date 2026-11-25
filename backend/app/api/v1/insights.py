"""Insights endpoint: GET /api/v1/insights."""

from __future__ import annotations

from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Depends

from app.api.dependencies import get_dataset, utc_now
from app.services.insights import compute_insights

router = APIRouter()


@router.get("/insights")
def get_insights(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
) -> dict[str, Any]:
    """Return 6 plain-language insight cards computed from the full dataset."""
    insights = compute_insights(df)
    return {
        "sample_size": int(len(df)),
        "excluded_missing_count": 0,
        "filters_applied": {},
        "generated_at": utc_now(),
        "data": {
            "insights": insights,
            "count": len(insights),
        },
    }
