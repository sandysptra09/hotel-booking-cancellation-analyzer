"""Stateless custom dataset template generator, validator, and analyzer.

Follows the "dataset adapts to application" principle: the application defines
6 fixed core columns (matching REQUIRED_MVP_COLUMNS), provides downloadable
editable templates (.xlsx and .csv), and runs the exact same statistical engine
in memory without ever modifying or persisting over the main dataset.
"""

from __future__ import annotations

import io
from pathlib import Path
from typing import Any

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
import pandas as pd

from app.core.formatting import format_p_value_info
from app.data.loader import MISSING_TOKENS, REQUIRED_MVP_COLUMNS
from app.services.descriptive import compute_numeric_histogram, summarize_numeric
from app.services.hypothesis import compute_chi_square, compute_mann_whitney
from app.services.probability import (
    StatisticalCalculationError,
    compute_cancellation_probabilities,
    compute_wilson_ci,
)

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_UPLOAD_ROWS = 50_000
ALLOWED_EXTENSIONS = {".csv", ".xlsx"}

# Ordered human-friendly fixed schema (same 6 columns as REQUIRED_MVP_COLUMNS)
TEMPLATE_COLUMNS: tuple[str, ...] = (
    "hotel",
    "is_canceled",
    "lead_time",
    "customer_type",
    "deposit_type",
    "market_segment",
)

CATEGORICAL_COLUMNS: tuple[str, ...] = (
    "hotel",
    "customer_type",
    "deposit_type",
    "market_segment",
)

TEMPLATE_SAMPLE_ROWS: list[dict[str, Any]] = [
    {"hotel": "City Hotel", "is_canceled": 1, "lead_time": 120, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Online TA"},
    {"hotel": "City Hotel", "is_canceled": 1, "lead_time": 210, "customer_type": "Transient", "deposit_type": "Non Refund", "market_segment": "Groups"},
    {"hotel": "City Hotel", "is_canceled": 0, "lead_time": 14, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Direct"},
    {"hotel": "City Hotel", "is_canceled": 0, "lead_time": 35, "customer_type": "Transient-Party", "deposit_type": "No Deposit", "market_segment": "Offline TA/TO"},
    {"hotel": "City Hotel", "is_canceled": 1, "lead_time": 95, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Online TA"},
    {"hotel": "City Hotel", "is_canceled": 0, "lead_time": 7, "customer_type": "Contract", "deposit_type": "No Deposit", "market_segment": "Corporate"},
    {"hotel": "City Hotel", "is_canceled": 1, "lead_time": 180, "customer_type": "Transient", "deposit_type": "Non Refund", "market_segment": "Groups"},
    {"hotel": "City Hotel", "is_canceled": 0, "lead_time": 28, "customer_type": "Transient-Party", "deposit_type": "No Deposit", "market_segment": "Online TA"},
    {"hotel": "City Hotel", "is_canceled": 1, "lead_time": 150, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Online TA"},
    {"hotel": "City Hotel", "is_canceled": 0, "lead_time": 5, "customer_type": "Group", "deposit_type": "No Deposit", "market_segment": "Direct"},
    {"hotel": "City Hotel", "is_canceled": 1, "lead_time": 240, "customer_type": "Transient", "deposit_type": "Non Refund", "market_segment": "Groups"},
    {"hotel": "City Hotel", "is_canceled": 0, "lead_time": 42, "customer_type": "Transient", "deposit_type": "Refundable", "market_segment": "Offline TA/TO"},
    {"hotel": "Resort Hotel", "is_canceled": 0, "lead_time": 21, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Direct"},
    {"hotel": "Resort Hotel", "is_canceled": 0, "lead_time": 12, "customer_type": "Transient-Party", "deposit_type": "No Deposit", "market_segment": "Direct"},
    {"hotel": "Resort Hotel", "is_canceled": 1, "lead_time": 165, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Online TA"},
    {"hotel": "Resort Hotel", "is_canceled": 0, "lead_time": 60, "customer_type": "Contract", "deposit_type": "No Deposit", "market_segment": "Offline TA/TO"},
    {"hotel": "Resort Hotel", "is_canceled": 0, "lead_time": 9, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Corporate"},
    {"hotel": "Resort Hotel", "is_canceled": 1, "lead_time": 135, "customer_type": "Transient", "deposit_type": "Non Refund", "market_segment": "Groups"},
    {"hotel": "Resort Hotel", "is_canceled": 0, "lead_time": 30, "customer_type": "Group", "deposit_type": "No Deposit", "market_segment": "Direct"},
    {"hotel": "Resort Hotel", "is_canceled": 0, "lead_time": 18, "customer_type": "Transient-Party", "deposit_type": "Refundable", "market_segment": "Online TA"},
    {"hotel": "Resort Hotel", "is_canceled": 1, "lead_time": 195, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Online TA"},
    {"hotel": "Resort Hotel", "is_canceled": 0, "lead_time": 4, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Direct"},
    {"hotel": "Resort Hotel", "is_canceled": 0, "lead_time": 52, "customer_type": "Contract", "deposit_type": "No Deposit", "market_segment": "Offline TA/TO"},
    {"hotel": "Resort Hotel", "is_canceled": 1, "lead_time": 110, "customer_type": "Transient", "deposit_type": "No Deposit", "market_segment": "Online TA"},
]

GUIDE_ROWS: list[tuple[str, str, str, str]] = [
    ("hotel", "Teks (Wajib)", "Nama/jenis hotel. Boleh diganti dengan nama hotel sendiri.", "City Hotel, Resort Hotel, Hotel Merdeka"),
    ("is_canceled", "Angka 0 atau 1 (Wajib)", "Status pembatalan: 0 = tidak dibatalkan, 1 = dibatalkan.", "0, 1"),
    ("lead_time", "Angka bulat >= 0 (Wajib)", "Jarak hari antara tanggal pemesanan dan tanggal kedatangan.", "0, 14, 120"),
    ("customer_type", "Teks (Wajib)", "Kategori tipe pelanggan/pemesan.", "Transient, Transient-Party, Contract, Group"),
    ("deposit_type", "Teks (Wajib)", "Kebijakan uang muka/deposit saat pemesanan.", "No Deposit, Non Refund, Refundable"),
    ("market_segment", "Teks (Wajib)", "Kanal atau segmen pasar pemesanan.", "Online TA, Offline TA/TO, Groups, Direct, Corporate"),
]


class CustomDatasetValidationError(ValueError):
    """Raised when an uploaded custom dataset fails format or schema validation."""


def build_template_csv() -> bytes:
    """Return an editable UTF-8 BOM CSV template with 6 fixed columns and 24 sample rows."""
    df = pd.DataFrame(TEMPLATE_SAMPLE_ROWS, columns=list(TEMPLATE_COLUMNS))
    return df.to_csv(index=False).encode("utf-8-sig")


def build_template_xlsx() -> bytes:
    """Return an editable Excel (.xlsx) template with Data_Template and Panduan_Pengisian sheets."""
    wb = openpyxl.Workbook()
    ws = wb.active
    assert ws is not None
    ws.title = "Data_Template"

    header_fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    body_font = Font(name="Calibri", size=10, color="1E293B")

    ws.append(list(TEMPLATE_COLUMNS))
    for col_idx in range(1, len(TEMPLATE_COLUMNS) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")

    for row in TEMPLATE_SAMPLE_ROWS:
        ws.append([row[col] for col in TEMPLATE_COLUMNS])

    for r_idx in range(2, len(TEMPLATE_SAMPLE_ROWS) + 2):
        for c_idx in range(1, len(TEMPLATE_COLUMNS) + 1):
            ws.cell(row=r_idx, column=c_idx).font = body_font

    ws.freeze_panes = "A2"
    col_widths = {"A": 18, "B": 15, "C": 14, "D": 20, "E": 16, "F": 18}
    for col_letter, width in col_widths.items():
        ws.column_dimensions[col_letter].width = width

    guide = wb.create_sheet(title="Panduan_Pengisian")
    guide.append(["Panduan Pengisian Template Dataset — Hotel Booking Cancellation Analyzer"])
    guide["A1"].font = Font(name="Calibri", size=13, bold=True, color="0F172A")
    guide.append([
        "Aturan Penting: Jangan mengubah atau menghapus nama header kolom pada baris ke-1 di sheet Data_Template. "
        "Anda bebas mengubah, menambah, atau mengganti seluruh baris data mulai baris ke-2 (maksimal 50.000 baris)."
    ])
    guide["A2"].font = Font(name="Calibri", size=10, italic=True, color="475569")
    guide.append([])

    guide.append(["Nama Kolom (Fix)", "Tipe & Aturan", "Penjelasan", "Contoh Nilai"])
    for c_idx in range(1, 5):
        cell = guide.cell(row=4, column=c_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="left", vertical="center")

    for row_tuple in GUIDE_ROWS:
        guide.append(list(row_tuple))

    for r_idx in range(5, 5 + len(GUIDE_ROWS)):
        for c_idx in range(1, 5):
            guide.cell(row=r_idx, column=c_idx).font = body_font

    guide_widths = {"A": 20, "B": 26, "C": 48, "D": 38}
    for col_letter, width in guide_widths.items():
        guide.column_dimensions[col_letter].width = width

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _parse_uploaded_file(filename: str, content_bytes: bytes) -> pd.DataFrame:
    if not filename or not filename.strip():
        raise CustomDatasetValidationError("Nama file tidak boleh kosong.")
    if len(content_bytes) == 0:
        raise CustomDatasetValidationError("File yang diunggah kosong (0 byte).")
    if len(content_bytes) > MAX_UPLOAD_BYTES:
        raise CustomDatasetValidationError(
            "Ukuran file melebihi batas maksimal 5 MB. Perkecil file atau gunakan format CSV."
        )

    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise CustomDatasetValidationError(
            f"Format file '{ext or 'tanpa ekstensi'}' tidak didukung. Gunakan file .csv atau .xlsx sesuai template."
        )

    try:
        if ext == ".csv":
            try:
                df = pd.read_csv(
                    io.BytesIO(content_bytes),
                    encoding="utf-8-sig",
                    na_values=MISSING_TOKENS,
                    keep_default_na=False,
                    low_memory=False,
                )
            except UnicodeDecodeError:
                df = pd.read_csv(
                    io.BytesIO(content_bytes),
                    encoding="latin-1",
                    na_values=MISSING_TOKENS,
                    keep_default_na=False,
                    low_memory=False,
                )
        else:
            df = pd.read_excel(
                io.BytesIO(content_bytes),
                sheet_name=0,
                engine="openpyxl",
                na_values=MISSING_TOKENS,
                keep_default_na=False,
            )
    except Exception as exc:
        raise CustomDatasetValidationError(
            f"File gagal dibaca ({exc}). Pastikan file tidak rusak dan sesuai format template .csv atau .xlsx."
        ) from exc

    df.columns = [str(col).strip() for col in df.columns]

    if len(df) == 0:
        raise CustomDatasetValidationError(
            "File tidak memiliki baris data. Isi minimal beberapa baris reservasi di bawah baris header."
        )
    if len(df) > MAX_UPLOAD_ROWS:
        raise CustomDatasetValidationError(
            f"Jumlah baris ({len(df):,}) melebihi batas maksimal {MAX_UPLOAD_ROWS:,} baris untuk analisis unggahan mandiri."
        )

    missing_cols = [col for col in REQUIRED_MVP_COLUMNS if col not in df.columns]
    if missing_cols:
        raise CustomDatasetValidationError(
            f"Kolom wajib berikut tidak ditemukan: {', '.join(missing_cols)}. "
            "Unduh template resmi agar nama kolom sesuai."
        )

    # Validate binary is_canceled
    if df["is_canceled"].isna().any():
        bad_count = int(df["is_canceled"].isna().sum())
        raise CustomDatasetValidationError(
            f"Kolom 'is_canceled' memiliki {bad_count} baris kosong. Setiap baris wajib bernilai 0 atau 1."
        )
    numeric_target = pd.to_numeric(df["is_canceled"], errors="coerce")
    if numeric_target.isna().any() or not set(numeric_target.unique()).issubset({0, 1}):
        raise CustomDatasetValidationError(
            "Kolom 'is_canceled' hanya boleh berisi angka 0 (tidak batal) atau 1 (dibatalkan)."
        )
    df["is_canceled"] = numeric_target.astype(int)

    # Validate numeric non-negative lead_time
    df["lead_time"] = pd.to_numeric(df["lead_time"], errors="coerce")
    valid_lead = df["lead_time"].dropna()
    if len(valid_lead) == 0:
        raise CustomDatasetValidationError(
            "Kolom 'lead_time' tidak memiliki nilai angka yang valid."
        )
    if (valid_lead < 0).any():
        neg_count = int((valid_lead < 0).sum())
        raise CustomDatasetValidationError(
            f"Kolom 'lead_time' memiliki {neg_count} nilai negatif (< 0). Jarak hari pemesanan minimal 0."
        )

    # Clean whitespace in categorical columns
    for col in CATEGORICAL_COLUMNS:
        series = df[col].where(df[col].notna(), None)
        cleaned = series.map(lambda v: v.strip() if isinstance(v, str) else (None if v is None else str(v).strip()))
        df[col] = cleaned.replace("", pd.NA)

    return df


def _safe_chi_square(df: pd.DataFrame, variable: str) -> dict[str, Any]:
    try:
        res = compute_chi_square(df, variable=variable, alpha=0.05)
        p_info = format_p_value_info(
            res["p_value"],
            chi2_stat=res["chi2_statistic"],
            dof=res["degrees_of_freedom"],
        )
        return {
            "available": True,
            "variable": variable,
            "reason": None,
            "method": res["method"],
            "chi2_statistic": res["chi2_statistic"],
            "degrees_of_freedom": res["degrees_of_freedom"],
            "p_value": res["p_value"],
            "p_value_display": p_info["p_value_display"],
            "cramers_v": res["cramers_v"],
            "decision": res["decision"],
            "sample_size": res["sample_size"],
            "assumption_warnings": res["assumption_warnings"],
        }
    except StatisticalCalculationError as exc:
        return {
            "available": False,
            "variable": variable,
            "reason": str(exc),
        }


def _safe_mann_whitney(df: pd.DataFrame) -> dict[str, Any]:
    try:
        res = compute_mann_whitney(
            df, target_metric="lead_time", alternative="two-sided", alpha=0.05
        )
        p_info = format_p_value_info(
            res["p_value"],
            log10_p_value=res.get("log10_p_value"),
        )
        return {
            "available": True,
            "reason": None,
            "u_statistic": res["u_statistic"],
            "p_value": res["p_value"],
            "p_value_display": p_info["p_value_display"],
            "decision": res["decision"],
            "method": res["method"],
            "has_ties": res["has_ties"],
            "effect_size": res["effect_size"],
            "sample_size": res["sample_size"],
            "groups": res["groups"],
        }
    except StatisticalCalculationError as exc:
        return {
            "available": False,
            "reason": str(exc),
        }


def analyze_custom_dataset(filename: str, content_bytes: bytes) -> dict[str, Any]:
    """Validate and run complete statistical analysis on an uploaded custom dataset in RAM."""
    df = _parse_uploaded_file(filename, content_bytes)
    total_rows = int(len(df))
    canceled_count = int((df["is_canceled"] == 1).sum())
    not_canceled_count = total_rows - canceled_count
    overall = compute_wilson_ci(canceled_count, total_rows, confidence_level=0.95)

    lead_summary = summarize_numeric(df["lead_time"], "lead_time")
    bin_count = min(15, max(5, int(df["lead_time"].dropna().nunique())))
    lead_bins = compute_numeric_histogram(df["lead_time"], bins=bin_count)

    group_probabilities: dict[str, list[dict[str, Any]]] = {}
    for col in CATEGORICAL_COLUMNS:
        prob = compute_cancellation_probabilities(df, group_by=col, confidence_level=0.95)
        group_probabilities[col] = prob["groups"]

    chi_square_tests = {
        "hotel": _safe_chi_square(df, "hotel"),
        "customer_type": _safe_chi_square(df, "customer_type"),
        "deposit_type": _safe_chi_square(df, "deposit_type"),
        "market_segment": _safe_chi_square(df, "market_segment"),
    }
    mann_whitney = _safe_mann_whitney(df)

    core_df = df[list(TEMPLATE_COLUMNS)]
    duplicate_rows = int(core_df.duplicated(keep="first").sum())
    missing_per_column = {
        col: int(core_df[col].isna().sum()) for col in TEMPLATE_COLUMNS
    }
    extra_columns = [col for col in df.columns if col not in TEMPLATE_COLUMNS]

    preview_rows: list[dict[str, Any]] = []
    for record in core_df.head(20).to_dict(orient="records"):
        clean_row: dict[str, Any] = {}
        for k, v in record.items():
            if pd.isna(v):
                clean_row[k] = None
            elif k in ("is_canceled", "lead_time"):
                clean_row[k] = int(v)
            else:
                clean_row[k] = str(v)
        preview_rows.append(clean_row)

    return {
        "filename": Path(filename).name,
        "sample_size": total_rows,
        "overview": {
            "total_bookings": total_rows,
            "canceled_count": canceled_count,
            "not_canceled_count": not_canceled_count,
            "cancellation_rate": overall["proportion"],
            "ci_lower": overall["ci_lower"],
            "ci_upper": overall["ci_upper"],
            "confidence_level": overall["confidence_level"],
        },
        "lead_time": {
            "summary": lead_summary,
            "bins": lead_bins,
        },
        "group_probabilities": group_probabilities,
        "hypothesis_tests": {
            "chi_square": chi_square_tests,
            "mann_whitney": mann_whitney,
        },
        "quality": {
            "duplicate_rows": duplicate_rows,
            "missing_per_column": missing_per_column,
            "extra_columns_ignored": extra_columns,
            "required_columns": list(TEMPLATE_COLUMNS),
        },
        "preview": preview_rows,
    }
