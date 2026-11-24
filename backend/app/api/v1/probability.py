"""Probability and Wilson confidence interval endpoints."""

from __future__ import annotations

from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.dependencies import (
    GroupByVariable,
    apply_safe_filters,
    get_dataset,
    parse_filters,
    utc_now,
)
from app.schemas.responses import ConfidenceIntervalResponse, ProbabilityResponse
from app.services.filters import FilterParams
from app.services.probability import (
    StatisticalCalculationError,
    compute_cancellation_probabilities,
    compute_wilson_ci,
)

router = APIRouter()


@router.get("/probability", response_model=ProbabilityResponse)
def get_probability(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    filters: Annotated[FilterParams, Depends(parse_filters)],
    group_by: Annotated[GroupByVariable | None, Query()] = None,
    confidence_level: Annotated[float, Query(gt=0.0, lt=1.0)] = 0.95,
) -> dict[str, Any]:
    filtered, applied = apply_safe_filters(df, filters, allow_is_canceled=False)
    effective_group_by = group_by.value if group_by is not None else "hotel"
    try:
        res = compute_cancellation_probabilities(
            filtered,
            group_by=effective_group_by,
            confidence_level=confidence_level,
        )
    except StatisticalCalculationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return {
        "sample_size": res["sample_size"],
        "excluded_missing_count": res["excluded_missing_count"],
        "filters_applied": applied,
        "generated_at": utc_now(),
        "data": {
            "group_by": res["group_by"],
            "overall": res["overall"],
            "groups": res["groups"],
        },
    }


@router.get("/confidence-interval", response_model=ConfidenceIntervalResponse)
def get_confidence_interval(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    filters: Annotated[FilterParams, Depends(parse_filters)],
    group_by: Annotated[GroupByVariable | None, Query()] = None,
    group_value: Annotated[str | None, Query()] = None,
    confidence_level: Annotated[float, Query(gt=0.0, lt=1.0)] = 0.95,
) -> dict[str, Any]:
    if group_by is not None and not group_value:
        raise HTTPException(
            status_code=400,
            detail="Parameter 'group_value' is required when 'group_by' is provided.",
        )
    if group_value is not None and group_by is None:
        raise HTTPException(
            status_code=400,
            detail="Parameter 'group_by' is required when 'group_value' is provided.",
        )

    filtered, applied = apply_safe_filters(df, filters, allow_is_canceled=False)
    subset = filtered

    if group_by is not None and group_value is not None:
        col = group_by.value
        all_categories = set(df[col].dropna().astype(str).unique())
        if group_value not in all_categories:
            raise HTTPException(
                status_code=404,
                detail=f"Category '{group_value}' not found in '{col}'.",
            )
        subset = filtered.loc[filtered[col].astype(str) == group_value]

    trials = int(len(subset))
    successes = int((subset["is_canceled"] == 1).sum()) if trials > 0 else 0
    ci = compute_wilson_ci(
        successes=successes,
        trials=trials,
        confidence_level=confidence_level,
    )

    return {
        "sample_size": trials,
        "excluded_missing_count": 0,
        "filters_applied": applied,
        "generated_at": utc_now(),
        "data": {
            "group_by": group_by.value if group_by else None,
            "group_value": group_value,
            "result": ci,
        },
    }
