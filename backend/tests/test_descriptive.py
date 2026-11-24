"""Unit tests for descriptive statistics and anomaly counters."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from app.services.descriptive import (
    summarize_anomalies,
    summarize_categorical,
    summarize_numeric,
)


def test_summarize_numeric_ddof1_matches_hand_calculation() -> None:
    # Values: [10, 20, 30, 40], mean=25, sample std = sqrt(((15^2+5^2+5^2+15^2)/3)) = sqrt(500/3)
    s = pd.Series([10, 20, None, 30, 40])
    res = summarize_numeric(s, "lead_time")

    assert res["total_rows"] == 5
    assert res["sample_size"] == 4
    assert res["missing_count"] == 1
    assert res["ddof"] == 1
    assert res["mean"] == pytest.approx(25.0)
    assert res["median"] == pytest.approx(25.0)
    assert res["std"] == pytest.approx(np.sqrt(500.0 / 3.0))
    assert res["min"] == pytest.approx(10.0)
    assert res["max"] == pytest.approx(40.0)


def test_summarize_numeric_empty_series() -> None:
    res = summarize_numeric(pd.Series([None, None], dtype="float64"), "lead_time")
    assert res["available"] is False
    assert res["sample_size"] == 0
    assert res["missing_count"] == 2
    assert res["mean"] is None


def test_summarize_categorical_and_anomalies() -> None:
    df = pd.DataFrame(
        {
            "hotel": ["City Hotel", "City Hotel", "Resort Hotel", None],
            "adr": [-5.0, 100.0, 100.0, 50.0],
            "adults": [0, 2, 2, 1],
            "children": [0, 0, 0, 0],
            "babies": [0, 0, 0, 0],
        }
    )
    cat = summarize_categorical(df["hotel"], "hotel")
    assert cat["sample_size"] == 3
    assert cat["missing_count"] == 1
    assert cat["categories"][0]["category"] == "City Hotel"
    assert cat["categories"][0]["count"] == 2
    assert cat["categories"][0]["percentage"] == pytest.approx(200.0 / 3.0)

    anom = summarize_anomalies(df)
    assert anom["negative_adr_count"] == 1
    assert anom["zero_total_guests_count"] == 1
    assert anom["exact_duplicate_extra_rows"] == 0
