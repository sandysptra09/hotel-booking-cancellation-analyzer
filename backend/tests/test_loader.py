"""Unit tests for dataset loader, normalization, and leakage exclusion."""

from __future__ import annotations

from pathlib import Path

import pandas as pd
import pytest

from app.data.loader import (
    DatasetValidationError,
    get_explanatory_columns,
    get_temporary_deduplicated,
    load_dataset,
)


def _write_csv(path: Path, content: str) -> Path:
    path.write_text(content, encoding="utf-8")
    return path


def test_load_dataset_normalizes_missing_and_preserves_undefined(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "sample.csv",
        "hotel,is_canceled,lead_time,customer_type,deposit_type,market_segment,children,country,reservation_status,reservation_status_date\n"
        "City Hotel,1,10,Transient,No Deposit,Online TA,NA,NULL,Canceled,2016-01-01\n"
        "Resort Hotel,0,5,Group,Refundable,Undefined,2,PRT,Check-Out,2016-01-02\n",
    )
    df = load_dataset(csv_path)

    assert len(df) == 2
    assert pd.isna(df.loc[0, "children"])
    assert pd.isna(df.loc[0, "country"])
    assert df.loc[1, "market_segment"] == "Undefined"
    assert df["is_canceled"].tolist() == [1, 0]

    explanatory = get_explanatory_columns(df)
    assert "is_canceled" not in explanatory
    assert "reservation_status" not in explanatory
    assert "reservation_status_date" not in explanatory
    assert "hotel" in explanatory


def test_load_dataset_rejects_missing_required_columns(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "bad_cols.csv",
        "hotel,is_canceled,lead_time\nCity Hotel,0,12\n",
    )
    with pytest.raises(DatasetValidationError, match="Missing required MVP columns"):
        load_dataset(csv_path)


def test_load_dataset_rejects_non_binary_target(tmp_path: Path) -> None:
    csv_path = _write_csv(
        tmp_path / "bad_target.csv",
        "hotel,is_canceled,lead_time,customer_type,deposit_type,market_segment\n"
        "City Hotel,2,10,Transient,No Deposit,Online TA\n",
    )
    with pytest.raises(DatasetValidationError, match="binary values 0 and 1"):
        load_dataset(csv_path)


def test_temporary_deduplicated_does_not_mutate_original() -> None:
    df = pd.DataFrame(
        {
            "hotel": ["City Hotel", "City Hotel", "Resort Hotel"],
            "is_canceled": [1, 1, 0],
            "lead_time": [10, 10, 20],
        }
    )
    dedup_df, info = get_temporary_deduplicated(df)
    assert len(df) == 3
    assert len(dedup_df) == 2
    assert info == {
        "original_rows": 3,
        "deduplicated_rows": 2,
        "removed_exact_duplicates": 1,
    }
