"""Hypothesis testing endpoints (Chi-Square & Mann-Whitney U)."""

from __future__ import annotations

from enum import Enum
from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.dependencies import (
    MULTIPLE_TESTING_NOTE,
    GroupByVariable,
    apply_safe_filters,
    get_dataset,
    parse_filters,
    utc_now,
)
from app.core.formatting import format_p_value_info
from app.schemas.responses import ChiSquareResponse, MannWhitneyResponse
from app.services.filters import FilterParams
from app.services.hypothesis import compute_chi_square, compute_mann_whitney
from app.services.probability import StatisticalCalculationError

router = APIRouter()


class MannWhitneyMetric(str, Enum):
    lead_time = "lead_time"


class AlternativeType(str, Enum):
    two_sided = "two-sided"
    less = "less"
    greater = "greater"


@router.get("/hypothesis/chi-square", response_model=ChiSquareResponse)
def get_chi_square(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    filters: Annotated[FilterParams, Depends(parse_filters)],
    variable: Annotated[GroupByVariable, Query()],
    alpha: Annotated[float, Query(gt=0.0, lt=1.0)] = 0.05,
) -> dict[str, Any]:
    filtered, applied = apply_safe_filters(df, filters, allow_is_canceled=False)
    try:
        res = compute_chi_square(filtered, variable=variable.value, alpha=alpha)
    except StatisticalCalculationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    p_info = format_p_value_info(
        res["p_value"],
        chi2_stat=res["chi2_statistic"],
        dof=res["degrees_of_freedom"],
    )
    res.update(p_info)
    res["multiple_testing_note"] = MULTIPLE_TESTING_NOTE

    return {
        "sample_size": res["sample_size"],
        "excluded_missing_count": res["excluded_missing_count"],
        "filters_applied": applied,
        "generated_at": utc_now(),
        "data": res,
    }


@router.get("/hypothesis/mann-whitney", response_model=MannWhitneyResponse)
def get_mann_whitney(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    filters: Annotated[FilterParams, Depends(parse_filters)],
    target_metric: Annotated[MannWhitneyMetric, Query()] = MannWhitneyMetric.lead_time,
    alternative: Annotated[AlternativeType, Query()] = AlternativeType.two_sided,
    alpha: Annotated[float, Query(gt=0.0, lt=1.0)] = 0.05,
) -> dict[str, Any]:
    filtered, applied = apply_safe_filters(df, filters, allow_is_canceled=False)
    try:
        res = compute_mann_whitney(
            filtered,
            target_metric=target_metric.value,
            alternative=alternative.value,
            alpha=alpha,
        )
    except StatisticalCalculationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    p_info = format_p_value_info(
        res["p_value"],
        log10_p_value=res.get("log10_p_value"),
    )
    res.update(p_info)
    res["multiple_testing_note"] = MULTIPLE_TESTING_NOTE

    return {
        "sample_size": res["sample_size"],
        "excluded_missing_count": res["excluded_missing_count"],
        "filters_applied": applied,
        "generated_at": utc_now(),
        "data": res,
    }
