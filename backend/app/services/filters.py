"""Shared filtering service for consistent population selection across analyses."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import pandas as pd


class FilterValidationError(ValueError):
    """Raised when filter parameters are invalid or unsupported for an analysis."""


@dataclass(frozen=True)
class FilterParams:
    """Shared filter criteria aligned with docs/10-API-contract.md."""

    hotel: str | None = None
    is_canceled: int | None = None
    customer_type: str | None = None
    deposit_type: str | None = None
    market_segment: str | None = None
    lead_time_min: int | None = None
    lead_time_max: int | None = None


def apply_filters(
    df: pd.DataFrame,
    filters: FilterParams | None = None,
    *,
    allow_is_canceled: bool = True,
) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Validate and apply shared filters to a DataFrame copy.

    Args:
        df: Source DataFrame (not mutated).
        filters: Optional filter parameters.
        allow_is_canceled: Must be False for outcome-comparison analyses
            (probability, confidence interval, chi-square, Mann-Whitney).

    Returns:
        Tuple of (filtered DataFrame copy, dictionary of applied filters).
    """
    if filters is None:
        return df.copy(), {}

    if not allow_is_canceled and filters.is_canceled is not None:
        raise FilterValidationError(
            "Filter 'is_canceled' is not allowed for analyses that require both outcome classes."
        )

    if filters.is_canceled is not None and filters.is_canceled not in (0, 1):
        raise FilterValidationError("Filter 'is_canceled' must be 0 or 1.")

    if filters.lead_time_min is not None and filters.lead_time_min < 0:
        raise FilterValidationError("Filter 'lead_time_min' must be >= 0.")

    if filters.lead_time_max is not None and filters.lead_time_max < 0:
        raise FilterValidationError("Filter 'lead_time_max' must be >= 0.")

    if (
        filters.lead_time_min is not None
        and filters.lead_time_max is not None
        and filters.lead_time_min > filters.lead_time_max
    ):
        raise FilterValidationError(
            "Filter 'lead_time_min' cannot be greater than 'lead_time_max'."
        )

    mask = pd.Series(True, index=df.index)
    applied: dict[str, Any] = {}

    categorical_checks = (
        ("hotel", filters.hotel),
        ("customer_type", filters.customer_type),
        ("deposit_type", filters.deposit_type),
        ("market_segment", filters.market_segment),
    )

    for col, value in categorical_checks:
        if value is not None:
            if col not in df.columns:
                raise FilterValidationError(f"Column '{col}' not found in dataset.")
            valid_values = set(df[col].dropna().astype(str).unique())
            if value not in valid_values:
                raise FilterValidationError(
                    f"Invalid value '{value}' for filter '{col}'."
                )
            mask &= df[col].astype(str) == value
            applied[col] = value

    if filters.is_canceled is not None:
        mask &= df["is_canceled"] == filters.is_canceled
        applied["is_canceled"] = filters.is_canceled

    if filters.lead_time_min is not None:
        mask &= df["lead_time"].notna() & (df["lead_time"] >= filters.lead_time_min)
        applied["lead_time_min"] = filters.lead_time_min

    if filters.lead_time_max is not None:
        mask &= df["lead_time"].notna() & (df["lead_time"] <= filters.lead_time_max)
        applied["lead_time_max"] = filters.lead_time_max

    return df.loc[mask].copy(), applied
