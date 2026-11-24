"""Unit tests for duplicate sensitivity analysis."""

from __future__ import annotations

import pandas as pd

from app.services.sensitivity import run_duplicate_sensitivity_analysis


def test_sensitivity_analysis_compares_full_and_deduplicated() -> None:
    df = pd.DataFrame(
        {
            "hotel": ["City Hotel"] * 20 + ["Resort Hotel"] * 20,
            "customer_type": ["Transient"] * 30 + ["Group"] * 10,
            "is_canceled": [1] * 15 + [0] * 5 + [1] * 5 + [0] * 15,
            "lead_time": [100] * 15 + [10] * 5 + [80] * 5 + [20] * 15,
        }
    )
    res = run_duplicate_sensitivity_analysis(df)

    assert len(df) == 40
    assert res["deduplication_info"]["original_rows"] == 40
    assert res["deduplication_info"]["deduplicated_rows"] == 5
    assert res["deduplication_info"]["removed_exact_duplicates"] == 35
    assert res["full_dataset"]["sample_size"] == 40
    assert res["deduplicated_temporary"]["sample_size"] == 5
    assert "independence" in res["methodological_note"].lower()
