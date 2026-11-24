"""Duplicate sensitivity analysis endpoint (/api/v1/sensitivity/duplicates)."""

from __future__ import annotations

from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Depends

from app.api.dependencies import get_dataset, utc_now
from app.schemas.responses import SensitivityResponse
from app.services.sensitivity import compute_duplicate_sensitivity_report

router = APIRouter()


@router.get("/sensitivity/duplicates", response_model=SensitivityResponse)
def get_duplicate_sensitivity(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
) -> dict[str, Any]:
    report = compute_duplicate_sensitivity_report(df)
    return {
        "sample_size": report["full_dataset"]["sample_size"],
        "excluded_missing_count": 0,
        "filters_applied": {},
        "generated_at": utc_now(),
        "data": report,
    }
