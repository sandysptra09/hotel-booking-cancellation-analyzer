"""Unit tests for shared filtering service."""

from __future__ import annotations

import pandas as pd
import pytest

from app.services.filters import FilterParams, FilterValidationError, apply_filters


@pytest.fixture
def sample_df() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "hotel": ["City Hotel", "City Hotel", "Resort Hotel", "Resort Hotel"],
            "is_canceled": [1, 0, 1, 0],
            "customer_type": ["Transient", "Group", "Transient", "Contract"],
            "deposit_type": ["No Deposit", "No Deposit", "Non Refund", "Refundable"],
            "market_segment": ["Online TA", "Direct", "Groups", "Undefined"],
            "lead_time": [10, 50, 100, 200],
        }
    )


def test_apply_filters_valid_combination(sample_df: pd.DataFrame) -> None:
    filtered, applied = apply_filters(
        sample_df,
        FilterParams(hotel="City Hotel", lead_time_min=5, lead_time_max=30),
    )
    assert len(filtered) == 1
    assert filtered.iloc[0]["lead_time"] == 10
    assert applied == {"hotel": "City Hotel", "lead_time_min": 5, "lead_time_max": 30}


def test_apply_filters_rejects_is_canceled_when_disallowed(sample_df: pd.DataFrame) -> None:
    with pytest.raises(FilterValidationError, match="not allowed"):
        apply_filters(
            sample_df,
            FilterParams(is_canceled=1),
            allow_is_canceled=False,
        )


def test_apply_filters_rejects_invalid_lead_time_range(sample_df: pd.DataFrame) -> None:
    with pytest.raises(FilterValidationError, match="cannot be greater"):
        apply_filters(sample_df, FilterParams(lead_time_min=100, lead_time_max=50))


def test_apply_filters_rejects_unknown_category(sample_df: pd.DataFrame) -> None:
    with pytest.raises(FilterValidationError, match="Invalid value"):
        apply_filters(sample_df, FilterParams(hotel="Unknown Hotel"))
