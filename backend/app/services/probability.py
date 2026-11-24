"""Empirical cancellation probability and Wilson confidence interval services."""

from __future__ import annotations

from typing import Any

import pandas as pd
from statsmodels.stats.proportion import proportion_confint

from app.data.loader import LEAKAGE_COLUMNS


class StatisticalCalculationError(ValueError):
    """Raised when statistical calculation parameters or data are invalid."""


def compute_wilson_ci(
    successes: int,
    trials: int,
    confidence_level: float = 0.95,
) -> dict[str, Any]:
    """Compute proportion and Wilson score confidence interval.

    Handles trials == 0 explicitly as unavailable rather than returning zero bounds.
    """
    if not (0.0 < confidence_level < 1.0):
        raise StatisticalCalculationError("confidence_level must be between 0 and 1.")
    if trials < 0 or successes < 0 or successes > trials:
        raise StatisticalCalculationError(
            "Invalid counts: must satisfy 0 <= successes <= trials."
        )

    if trials == 0:
        return {
            "successes": 0,
            "trials": 0,
            "proportion": None,
            "confidence_level": confidence_level,
            "ci_lower": None,
            "ci_upper": None,
            "available": False,
            "warning": "Sample size n=0; proportion and confidence interval are unavailable.",
        }

    alpha = 1.0 - confidence_level
    ci_low, ci_high = proportion_confint(
        count=successes,
        nobs=trials,
        alpha=alpha,
        method="wilson",
    )

    return {
        "successes": int(successes),
        "trials": int(trials),
        "proportion": float(successes / trials),
        "confidence_level": float(confidence_level),
        "ci_lower": float(ci_low),
        "ci_upper": float(ci_high),
        "available": True,
        "warning": None,
    }


def compute_cancellation_probabilities(
    df: pd.DataFrame,
    group_by: str | None = None,
    confidence_level: float = 0.95,
) -> dict[str, Any]:
    """Compute overall and optional grouped empirical cancellation probabilities."""
    if group_by is not None:
        if group_by in LEAKAGE_COLUMNS or group_by == "is_canceled":
            raise StatisticalCalculationError(
                f"Column '{group_by}' cannot be used as a grouping predictor."
            )
        if group_by not in df.columns:
            raise StatisticalCalculationError(f"Grouping column '{group_by}' not found.")

    required_cols = ["is_canceled"] + ([group_by] if group_by else [])
    total_before_missing = int(len(df))
    complete_df = df.dropna(subset=required_cols)
    sample_size = int(len(complete_df))
    excluded_missing_count = total_before_missing - sample_size

    overall_successes = int((complete_df["is_canceled"] == 1).sum())
    overall = compute_wilson_ci(
        successes=overall_successes,
        trials=sample_size,
        confidence_level=confidence_level,
    )

    groups: list[dict[str, Any]] = []
    if group_by is not None and sample_size > 0:
        grouped = complete_df.groupby(group_by, dropna=True, observed=True)["is_canceled"]
        for label, series in grouped:
            trials = int(len(series))
            successes = int((series == 1).sum())
            ci_res = compute_wilson_ci(
                successes=successes,
                trials=trials,
                confidence_level=confidence_level,
            )
            groups.append({"group": str(label), **ci_res})
        groups.sort(key=lambda item: item["trials"], reverse=True)

    return {
        "sample_size": sample_size,
        "excluded_missing_count": excluded_missing_count,
        "group_by": group_by,
        "overall": overall,
        "groups": groups,
    }
