"""Descriptive statistics and anomaly reporting services."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd


def summarize_numeric(series: pd.Series, name: str) -> dict[str, Any]:
    """Compute descriptive statistics for a numeric series using sample std (ddof=1)."""
    total_rows = int(len(series))
    numeric = pd.to_numeric(series, errors="coerce")
    valid = numeric.dropna()
    n = int(len(valid))
    missing_count = total_rows - n

    if n == 0:
        return {
            "variable": name,
            "total_rows": total_rows,
            "sample_size": 0,
            "missing_count": missing_count,
            "available": False,
            "ddof": 1,
            "mean": None,
            "median": None,
            "std": None,
            "min": None,
            "max": None,
            "q1": None,
            "q3": None,
            "iqr": None,
        }

    q1 = float(np.quantile(valid, 0.25))
    q3 = float(np.quantile(valid, 0.75))
    std_val = float(valid.std(ddof=1)) if n > 1 else 0.0

    return {
        "variable": name,
        "total_rows": total_rows,
        "sample_size": n,
        "missing_count": missing_count,
        "available": True,
        "ddof": 1,
        "mean": float(valid.mean()),
        "median": float(valid.median()),
        "std": std_val,
        "min": float(valid.min()),
        "max": float(valid.max()),
        "q1": q1,
        "q3": q3,
        "iqr": q3 - q1,
    }


def summarize_categorical(series: pd.Series, name: str) -> dict[str, Any]:
    """Compute frequency and percentage table for a categorical series."""
    total_rows = int(len(series))
    valid = series.dropna().astype(str)
    n = int(len(valid))
    missing_count = total_rows - n

    counts = valid.value_counts(dropna=True)
    categories = [
        {
            "category": str(cat),
            "count": int(cnt),
            "percentage": (float(cnt) / n * 100.0) if n > 0 else 0.0,
        }
        for cat, cnt in counts.items()
    ]

    return {
        "variable": name,
        "total_rows": total_rows,
        "sample_size": n,
        "missing_count": missing_count,
        "categories": categories,
    }


def summarize_anomalies(df: pd.DataFrame) -> dict[str, Any]:
    """Count known domain anomalies without mutating the dataset."""
    total_rows = int(len(df))
    negative_adr_count = 0
    if "adr" in df.columns:
        adr_num = pd.to_numeric(df["adr"], errors="coerce")
        negative_adr_count = int((adr_num < 0).sum())

    zero_total_guests_count = 0
    if all(col in df.columns for col in ("adults", "children", "babies")):
        adults = pd.to_numeric(df["adults"], errors="coerce").fillna(0)
        children = pd.to_numeric(df["children"], errors="coerce").fillna(0)
        babies = pd.to_numeric(df["babies"], errors="coerce").fillna(0)
        zero_total_guests_count = int(((adults + children + babies) == 0).sum())

    exact_duplicate_extra_rows = int(df.duplicated(keep="first").sum())

    return {
        "total_rows": total_rows,
        "negative_adr_count": negative_adr_count,
        "zero_total_guests_count": zero_total_guests_count,
        "exact_duplicate_extra_rows": exact_duplicate_extra_rows,
    }


def compute_arrival_date_bounds(df: pd.DataFrame) -> tuple[str | None, str | None]:
    """Compute minimum and maximum arrival date strings (YYYY-MM-DD) if columns exist."""
    required = {"arrival_date_year", "arrival_date_month", "arrival_date_day_of_month"}
    if not required.issubset(df.columns) or df.empty:
        return None, None
    month_map = {
        "January": 1, "February": 2, "March": 3, "April": 4,
        "May": 5, "June": 6, "July": 7, "August": 8,
        "September": 9, "October": 10, "November": 11, "December": 12,
    }
    months = df["arrival_date_month"].map(month_map)
    valid = (
        months.notna()
        & df["arrival_date_year"].notna()
        & df["arrival_date_day_of_month"].notna()
    )
    if not valid.any():
        return None, None
    dates = pd.to_datetime(
        {
            "year": df.loc[valid, "arrival_date_year"].astype(int),
            "month": months.loc[valid].astype(int),
            "day": df.loc[valid, "arrival_date_day_of_month"].astype(int),
        },
        errors="coerce",
    ).dropna()
    if dates.empty:
        return None, None
    return dates.min().strftime("%Y-%m-%d"), dates.max().strftime("%Y-%m-%d")


def compute_numeric_histogram(series: pd.Series, bins: int = 20) -> list[dict[str, Any]]:
    """Compute histogram bin edges and counts for non-missing numeric observations."""
    valid = pd.to_numeric(series, errors="coerce").dropna().to_numpy(dtype=float)
    if len(valid) == 0:
        return []
    counts, edges = np.histogram(valid, bins=bins)
    return [
        {
            "bin_start": float(edges[idx]),
            "bin_end": float(edges[idx + 1]),
            "count": int(count),
        }
        for idx, count in enumerate(counts)
    ]
