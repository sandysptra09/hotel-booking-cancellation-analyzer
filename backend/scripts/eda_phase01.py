"""Phase 01: Read-only Dataset Exploration and Validation for hotel_bookings.csv.

Uses only Python standard library so it runs reproducibly without external dependencies.
Never modifies or overwrites the raw CSV input.
"""

from __future__ import annotations

import csv
import hashlib
import json
import statistics
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

RAW_CSV_PATH = Path("backend/data/raw/hotel_bookings.csv")
REPORTS_DIR = Path("backend/data/reports")
MANIFEST_PATH = REPORTS_DIR / "data_manifest.json"
SUMMARY_JSON_PATH = REPORTS_DIR / "eda_summary.json"

REQUIRED_MVP_COLUMNS = [
    "is_canceled",
    "hotel",
    "lead_time",
    "customer_type",
    "deposit_type",
    "market_segment",
]

KEY_CATEGORICAL_COLUMNS = [
    "is_canceled",
    "hotel",
    "customer_type",
    "deposit_type",
    "market_segment",
    "distribution_channel",
    "meal",
    "is_repeated_guest",
    "reservation_status",
    "arrival_date_year",
]

MISSING_TOKENS = {"", "NA", "N/A", "NULL", "null", "NaN", "nan", "None"}


def compute_sha256(path: Path) -> str:
    """Compute SHA-256 hex digest of a file without modifying it."""
    hasher = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


def try_float(val: str) -> float | None:
    """Return float if parseable, else None."""
    try:
        return float(val)
    except ValueError:
        return None


def try_int(val: str) -> int | None:
    """Return int if strictly integer-like, else None."""
    try:
        return int(val)
    except ValueError:
        f = try_float(val)
        if f is not None and f.is_integer():
            return int(f)
        return None


def main() -> None:
    if not RAW_CSV_PATH.exists():
        raise FileNotFoundError(f"Raw dataset not found at {RAW_CSV_PATH}")

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    file_size = RAW_CSV_PATH.stat().st_size
    sha256 = compute_sha256(RAW_CSV_PATH)
    now_iso = datetime.now(timezone.utc).isoformat()

    with RAW_CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        header = next(reader)
        num_cols = len(header)

        row_count = 0
        malformed_rows = 0
        row_counter: Counter[tuple[str, ...]] = Counter()

        empty_counts = [0] * num_cols
        na_token_counts = [0] * num_cols
        unique_values: list[set[str]] = [set() for _ in range(num_cols)]
        int_ok = [0] * num_cols
        float_ok = [0] * num_cols
        non_missing_counts = [0] * num_cols

        numeric_values: dict[int, list[float]] = {i: [] for i in range(num_cols)}
        cat_counters: dict[str, Counter[str]] = {
            col: Counter() for col in KEY_CATEGORICAL_COLUMNS if col in header
        }
        cat_indices = {col: header.index(col) for col in cat_counters}

        first_rows: list[dict[str, str]] = []
        last_rows: list[dict[str, str]] = []

        # Suspicious value trackers
        idx_map = {name: i for i, name in enumerate(header)}
        neg_lead_time = 0
        neg_adr = 0
        zero_guests = 0
        invalid_is_canceled = Counter()
        arrival_dates: list[str] = []

        month_map = {
            "January": 1, "February": 2, "March": 3, "April": 4,
            "May": 5, "June": 6, "July": 7, "August": 8,
            "September": 9, "October": 10, "November": 11, "December": 12,
        }

        for row in reader:
            row_count += 1
            if len(row) != num_cols:
                malformed_rows += 1
                continue

            row_tuple = tuple(row)
            row_counter[row_tuple] += 1

            if len(first_rows) < 3:
                first_rows.append(dict(zip(header, row)))
            last_rows.append(dict(zip(header, row)))
            if len(last_rows) > 3:
                last_rows.pop(0)

            for i, raw_val in enumerate(row):
                val = raw_val.strip()
                if val == "":
                    empty_counts[i] += 1
                    continue
                if val in MISSING_TOKENS:
                    na_token_counts[i] += 1
                    continue

                non_missing_counts[i] += 1
                if len(unique_values[i]) < 5000:
                    unique_values[i].add(val)

                iv = try_int(val)
                if iv is not None:
                    int_ok[i] += 1
                fv = try_float(val)
                if fv is not None:
                    float_ok[i] += 1
                    numeric_values[i].append(fv)

            for col, idx in cat_indices.items():
                cat_counters[col][row[idx].strip()] += 1

            # Domain checks
            if "lead_time" in idx_map:
                lt = try_float(row[idx_map["lead_time"]].strip())
                if lt is not None and lt < 0:
                    neg_lead_time += 1
            if "adr" in idx_map:
                adr_v = try_float(row[idx_map["adr"]].strip())
                if adr_v is not None and adr_v < 0:
                    neg_adr += 1
            if all(k in idx_map for k in ("adults", "children", "babies")):
                a = try_float(row[idx_map["adults"]].strip()) or 0.0
                c = try_float(row[idx_map["children"]].strip()) or 0.0
                b = try_float(row[idx_map["babies"]].strip()) or 0.0
                if (a + c + b) == 0:
                    zero_guests += 1
            if "is_canceled" in idx_map:
                ic = row[idx_map["is_canceled"]].strip()
                if ic not in {"0", "1"}:
                    invalid_is_canceled[ic] += 1
            if all(k in idx_map for k in ("arrival_date_year", "arrival_date_month", "arrival_date_day_of_month")):
                y = try_int(row[idx_map["arrival_date_year"]].strip())
                m = month_map.get(row[idx_map["arrival_date_month"]].strip())
                d = try_int(row[idx_map["arrival_date_day_of_month"]].strip())
                if y and m and d:
                    arrival_dates.append(f"{y:04d}-{m:02d}-{d:02d}")

    exact_duplicate_extra_rows = sum(cnt - 1 for cnt in row_counter.values() if cnt > 1)
    distinct_rows = len(row_counter)
    rows_involved_in_duplicates = sum(cnt for cnt in row_counter.values() if cnt > 1)

    columns_profile: list[dict[str, Any]] = []
    for i, name in enumerate(header):
        nm = non_missing_counts[i]
        total_missing = empty_counts[i] + na_token_counts[i]
        if nm > 0 and int_ok[i] == nm:
            inferred_type = "integer"
        elif nm > 0 and float_ok[i] == nm:
            inferred_type = "float"
        else:
            inferred_type = "string/categorical"

        col_info: dict[str, Any] = {
            "name": name,
            "inferred_type": inferred_type,
            "non_missing_count": nm,
            "empty_count": empty_counts[i],
            "na_token_count": na_token_counts[i],
            "total_missing_count": total_missing,
            "missing_pct": round((total_missing / row_count) * 100, 4) if row_count else 0.0,
            "unique_count_capped_5000": len(unique_values[i]),
        }
        if inferred_type in {"integer", "float"} and numeric_values[i]:
            vals = numeric_values[i]
            col_info["min"] = min(vals)
            col_info["max"] = max(vals)
            col_info["mean"] = round(statistics.fmean(vals), 4)
            col_info["median"] = round(statistics.median(vals), 4)
        columns_profile.append(col_info)

    missing_required = [c for c in REQUIRED_MVP_COLUMNS if c not in header]

    manifest = {
        "source_url": "https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand",
        "publication_doi": "https://doi.org/10.1016/j.dib.2018.11.126",
        "original_file_name": RAW_CSV_PATH.name,
        "relative_path": str(RAW_CSV_PATH),
        "file_size_bytes": file_size,
        "sha256": sha256,
        "row_count": row_count,
        "column_count": num_cols,
        "column_names": header,
        "validation_timestamp": now_iso,
        "preprocessing_version": "phase-01-raw-inspection-v1",
        "required_mvp_columns_present": len(missing_required) == 0,
        "missing_required_columns": missing_required,
    }

    with MANIFEST_PATH.open("w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2)

    summary = {
        "manifest": manifest,
        "malformed_rows": malformed_rows,
        "distinct_rows": distinct_rows,
        "exact_duplicate_extra_rows": exact_duplicate_extra_rows,
        "rows_involved_in_duplicates": rows_involved_in_duplicates,
        "arrival_date_min": min(arrival_dates) if arrival_dates else None,
        "arrival_date_max": max(arrival_dates) if arrival_dates else None,
        "domain_checks": {
            "negative_lead_time_count": neg_lead_time,
            "negative_adr_count": neg_adr,
            "zero_total_guests_count": zero_guests,
            "invalid_is_canceled_values": dict(invalid_is_canceled),
        },
        "categorical_distributions": {
            col: dict(cnt.most_common()) for col, cnt in cat_counters.items()
        },
        "columns_profile": columns_profile,
        "first_3_rows_sample": first_rows,
        "last_3_rows_sample": last_rows,
    }

    with SUMMARY_JSON_PATH.open("w", encoding="utf-8") as sf:
        json.dump(summary, sf, indent=2)

    print(f"Rows: {row_count}, Columns: {num_cols}, Malformed: {malformed_rows}")
    print(f"SHA-256: {sha256}")
    print(f"Duplicates (extra rows): {exact_duplicate_extra_rows} (distinct: {distinct_rows})")
    print(f"Arrival span: {summary['arrival_date_min']} to {summary['arrival_date_max']}")
    print(f"Missing (>0): {[(c['name'], c['total_missing_count'], c['missing_pct']) for c in columns_profile if c['total_missing_count'] > 0]}")
    print(f"is_canceled: {summary['categorical_distributions'].get('is_canceled')}")
    print(f"hotel: {summary['categorical_distributions'].get('hotel')}")


if __name__ == "__main__":
    main()
