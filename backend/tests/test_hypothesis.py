"""Unit tests for chi-square independence and Mann-Whitney U services."""

from __future__ import annotations

import math

import pandas as pd
import pytest

from app.services.hypothesis import compute_chi_square, compute_mann_whitney
from app.services.probability import StatisticalCalculationError


def test_chi_square_matches_hand_calculated_2x2() -> None:
    # Hotel A: 30 canceled, 10 not canceled (n=40)
    # Hotel B: 10 canceled, 30 not canceled (n=40)
    # Total n=80, chi2 = 20.0, df = 1, Cramer's V = sqrt(20 / 80) = 0.5
    df = pd.DataFrame(
        {
            "hotel": ["A"] * 40 + ["B"] * 40,
            "is_canceled": [1] * 30 + [0] * 10 + [1] * 10 + [0] * 30,
        }
    )
    res = compute_chi_square(df, variable="hotel")
    assert res["method"] == "pearson_chi2"
    assert res["sample_size"] == 80
    assert res["degrees_of_freedom"] == 1
    assert res["chi2_statistic"] == pytest.approx(20.0)
    assert res["cramers_v"] == pytest.approx(0.5)
    assert res["decision"] == "reject H0"
    assert res["is_exploratory"] is False


def test_chi_square_sparse_2x2_uses_fisher_exact() -> None:
    df = pd.DataFrame(
        {
            "hotel": ["A"] * 6 + ["B"] * 6,
            "is_canceled": [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1],
        }
    )
    res = compute_chi_square(df, variable="hotel")
    assert res["method"] == "fisher_exact"
    assert len(res["assumption_warnings"]) >= 1


def test_chi_square_sparse_multigroup_uses_monte_carlo() -> None:
    df = pd.DataFrame(
        {
            "market_segment": ["Online TA"] * 20 + ["Groups"] * 20 + ["Undefined"] * 2,
            "is_canceled": [1] * 10 + [0] * 10 + [1] * 5 + [0] * 15 + [1, 0],
        }
    )
    res = compute_chi_square(
        df, variable="market_segment", monte_carlo_replicates=500, random_seed=123
    )
    assert res["method"] == "monte_carlo_chi2"
    assert res["is_exploratory"] is True
    assert len(res["assumption_warnings"]) >= 1


def test_chi_square_degenerate_table_and_leakage_guard() -> None:
    df = pd.DataFrame(
        {
            "hotel": ["City Hotel"] * 5,
            "is_canceled": [1, 0, 1, 0, 1],
            "reservation_status": ["Canceled", "Check-Out", "Canceled", "Check-Out", "Canceled"],
        }
    )
    with pytest.raises(StatisticalCalculationError, match="Degenerate"):
        compute_chi_square(df, variable="hotel")

    with pytest.raises(StatisticalCalculationError, match="cannot be used"):
        compute_chi_square(df, variable="reservation_status")


def test_mann_whitney_exact_and_rank_biserial_sign() -> None:
    # Canceled strictly larger than not_canceled: U_1 = n1 * n0 = 9, r_rb = +1.0
    df = pd.DataFrame(
        {
            "is_canceled": [1, 1, 1, 0, 0, 0],
            "lead_time": [100, 120, 140, 10, 20, 30],
        }
    )
    res = compute_mann_whitney(df)
    assert res["method"] == "exact"
    assert res["has_ties"] is False
    assert res["u_statistic"] == pytest.approx(9.0)
    assert res["effect_size"] == pytest.approx(1.0)
    assert res["groups"]["canceled"]["median"] == pytest.approx(120.0)
    assert res["groups"]["not_canceled"]["median"] == pytest.approx(20.0)


def test_mann_whitney_asymptotic_with_ties_and_empty_group() -> None:
    df_ties = pd.DataFrame(
        {
            "is_canceled": [1] * 10 + [0] * 10,
            "lead_time": [10, 10, 20, 20, 30, 30, 40, 40, 50, 50] * 2,
        }
    )
    res = compute_mann_whitney(df_ties)
    assert res["method"] == "asymptotic"
    assert res["has_ties"] is True
    assert res["effect_size"] == pytest.approx(0.0)
    assert res["decision"] == "fail to reject H0"

    df_empty = pd.DataFrame({"is_canceled": [1, 1], "lead_time": [10, 20]})
    with pytest.raises(StatisticalCalculationError, match="non-empty"):
        compute_mann_whitney(df_empty)
