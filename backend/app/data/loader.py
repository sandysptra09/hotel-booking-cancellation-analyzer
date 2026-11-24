"""Read-only CSV dataset loader, normalizer, and schema validator."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pandas as pd

REQUIRED_MVP_COLUMNS: tuple[str, ...] = (
    "is_canceled",
    "hotel",
    "lead_time",
    "customer_type",
    "deposit_type",
    "market_segment",
)

LEAKAGE_COLUMNS: tuple[str, ...] = (
    "reservation_status",
    "reservation_status_date",
)

MISSING_TOKENS: list[str] = ["", "NA", "N/A", "NULL", "null", "NaN", "nan", "None"]


class DatasetValidationError(ValueError):
    """Raised when the source dataset fails structural or domain validation."""


def load_dataset(csv_path: str | Path) -> pd.DataFrame:
    """Load the hotel bookings CSV safely without modifying the source file.

    Normalizes literal missing tokens (e.g., 'NA', 'NULL') to NaN/NA,
    validates required MVP columns, and checks binary `is_canceled` encoding.
    """
    path = Path(csv_path)
    if not path.exists():
        raise DatasetValidationError(f"Dataset file not found: {path}")

    df = pd.read_csv(
        path,
        encoding="utf-8-sig",
        na_values=MISSING_TOKENS,
        keep_default_na=False,
        low_memory=False,
    )

    missing_cols = [col for col in REQUIRED_MVP_COLUMNS if col not in df.columns]
    if missing_cols:
        raise DatasetValidationError(
            f"Missing required MVP columns: {', '.join(missing_cols)}"
        )

    if df["is_canceled"].isna().any():
        raise DatasetValidationError("Column 'is_canceled' contains missing values.")

    numeric_target = pd.to_numeric(df["is_canceled"], errors="coerce")
    if numeric_target.isna().any() or not set(numeric_target.unique()).issubset({0, 1}):
        raise DatasetValidationError(
            "Column 'is_canceled' must contain only binary values 0 and 1."
        )
    df["is_canceled"] = numeric_target.astype(int)

    df["lead_time"] = pd.to_numeric(df["lead_time"], errors="coerce")
    if "adr" in df.columns:
        df["adr"] = pd.to_numeric(df["adr"], errors="coerce")

    return df


def get_explanatory_columns(df: pd.DataFrame) -> list[str]:
    """Return columns eligible as explanatory variables (excluding outcome and leakage)."""
    excluded = {"is_canceled", *LEAKAGE_COLUMNS}
    return [col for col in df.columns if col not in excluded]


def get_temporary_deduplicated(df: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Return a temporary deduplicated copy without modifying the input DataFrame."""
    dedup_df = df.drop_duplicates(keep="first").copy()
    original_n = int(len(df))
    dedup_n = int(len(dedup_df))
    info = {
        "original_rows": original_n,
        "deduplicated_rows": dedup_n,
        "removed_exact_duplicates": original_n - dedup_n,
    }
    return dedup_df, info
