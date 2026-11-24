"""Unit tests for empirical probabilities and Wilson confidence intervals."""

from __future__ import annotations

import math

import pandas as pd
import pytest

from app.services.probability import (
    StatisticalCalculationError,
    compute_cancellation_probabilities,
    compute_wilson_ci,
)


def test_wilson_ci_matches_manual_formula() -> None:
    # x = 35, n = 100, z = 1.959963984540054 (95%)
    res = compute_wilson_ci(successes=35, trials=100, confidence_level=0.95)
    p = 0.35
    n = 100
    z = 1.959963984540054
    denom = 1.0 + (z**2) / n
    center = (p + (z**2) / (2 * n)) / denom
    half = (z * math.sqrt((p * (1 - p) + (z**2) / (4 * n)) / n)) / denom

    assert res["available"] is True
    assert res["proportion"] == pytest.approx(0.35)
    assert res["ci_lower"] == pytest.approx(center - half, rel=1e-6)
    assert res["ci_upper"] == pytest.approx(center + half, rel=1e-6)


def test_wilson_ci_handles_zero_trials() -> None:
    res = compute_wilson_ci(successes=0, trials=0)
    assert res["available"] is False
    assert res["proportion"] is None
    assert res["ci_lower"] is None
    assert res["ci_upper"] is None
    assert "n=0" in res["warning"]


def test_grouped_probabilities_and_leakage_guard() -> None:
    df = pd.DataFrame(
        {
            "hotel": ["City Hotel", "City Hotel", "Resort Hotel", None],
            "is_canceled": [1, 0, 0, 1],
            "reservation_status": ["Canceled", "Check-Out", "Check-Out", "Canceled"],
        }
    )
    res = compute_cancellation_probabilities(df, group_by="hotel")
    assert res["sample_size"] == 3
    assert res["excluded_missing_count"] == 1
    assert res["overall"]["successes"] == 1
    assert res["overall"]["trials"] == 3
    assert len(res["groups"]) == 2

    with pytest.raises(StatisticalCalculationError, match="cannot be used"):
        compute_cancellation_probabilities(df, group_by="reservation_status")
