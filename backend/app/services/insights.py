"""Insights service: compute plain-language insight cards from the dataset."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd

from app.data.loader import LEAKAGE_COLUMNS
from app.services.probability import compute_wilson_ci


def _pct(rate: float) -> str:
    """Format rate as Indonesian percentage string."""
    return f"{rate * 100:.1f}%".replace(".", ",")


def compute_insights(df: pd.DataFrame) -> list[dict[str, Any]]:
    """Compute 6 plain-language insight cards.

    All numbers are computed from the dataset; nothing is hardcoded.
    Returns a list of card dicts ordered for display.
    """
    if df is None or len(df) == 0:
        return []

    # Exclude leakage columns from any analysis
    work = df.drop(columns=[c for c in LEAKAGE_COLUMNS if c in df.columns], errors="ignore")
    n_total = int(len(work))

    insights: list[dict[str, Any]] = []

    # 1. Jenis Hotel
    if "hotel" in work.columns:
        hotel_grp = work.groupby("hotel", observed=True)["is_canceled"]
        hotel_rates: list[dict[str, Any]] = []
        for name, series in hotel_grp:
            n = int(len(series))
            canceled = int((series == 1).sum())
            hotel_rates.append({"hotel": str(name), "rate": canceled / n if n else 0, "n": n})
        hotel_rates.sort(key=lambda x: x["rate"], reverse=True)
        if len(hotel_rates) >= 2:
            top = hotel_rates[0]
            bot = hotel_rates[1]
            diff_pct = (top["rate"] - bot["rate"]) * 100
            insights.append({
                "id": "hotel",
                "category": "Jenis Hotel",
                "title": f"{top['hotel']} lebih sering dibatalkan",
                "value": _pct(top["rate"]),
                "summary": (
                    f"Tingkat pembatalan {top['hotel']} ({_pct(top['rate'])}) "
                    f"lebih tinggi {diff_pct:.1f} poin persentase dibandingkan "
                    f"{bot['hotel']} ({_pct(bot['rate'])}). "
                    "Ini hanya asosiasi observasional, bukan sebab-akibat."
                ),
                "detail_href": "/uji-hipotesis",
                "stat_note": f"n = {n_total:,}",
            })

    # 2. Lead Time (rata-rata hari batal vs tidak)
    if "lead_time" in work.columns:
        lt = work[["lead_time", "is_canceled"]].dropna()
        if len(lt) > 0:
            lt["lead_time"] = pd.to_numeric(lt["lead_time"], errors="coerce")
            lt = lt.dropna()
            mean_canceled = float(lt.loc[lt["is_canceled"] == 1, "lead_time"].mean())
            mean_not_canceled = float(lt.loc[lt["is_canceled"] == 0, "lead_time"].mean())
            diff = mean_canceled - mean_not_canceled
            insights.append({
                "id": "lead_time",
                "category": "Waktu Pesan (Lead Time)",
                "title": "Booking lebih awal lebih sering dibatalkan",
                "value": f"{mean_canceled:.0f} hari",
                "summary": (
                    f"Rata-rata jarak pesan reservasi yang akhirnya dibatalkan "
                    f"adalah {mean_canceled:.0f} hari, sedangkan yang tidak dibatalkan "
                    f"{mean_not_canceled:.0f} hari (selisih {abs(diff):.0f} hari). "
                    "Ini hanya asosiasi, bukan sebab-akibat."
                ),
                "detail_href": "/analisis-lead-time",
                "stat_note": f"n = {len(lt):,}",
            })

    # 3. Deposit Non Refund
    if "deposit_type" in work.columns:
        dep = work[["deposit_type", "is_canceled"]].dropna()
        nr = dep.loc[dep["deposit_type"] == "Non Refund"]
        if len(nr) > 0:
            rate_nr = float((nr["is_canceled"] == 1).mean())
            overall_rate = float((dep["is_canceled"] == 1).mean())
            insights.append({
                "id": "deposit_non_refund",
                "category": "Jenis Deposit",
                "title": "Non Refund sangat tinggi tingkat batalnya",
                "value": _pct(rate_nr),
                "summary": (
                    f"Dari {len(nr):,} booking dengan deposit Non Refund, "
                    f"{_pct(rate_nr)} akhirnya dibatalkan — jauh lebih tinggi dari "
                    f"rata-rata keseluruhan {_pct(overall_rate)}. "
                    "Hubungan ini bersifat observasional."
                ),
                "detail_href": "/probabilitas",
                "stat_note": f"n Non Refund = {len(nr):,}",
            })

    # 4. Tamu Langganan (is_repeated_guest)
    if "is_repeated_guest" in work.columns:
        rg = work[["is_repeated_guest", "is_canceled"]].dropna()
        if len(rg) > 0:
            rate_new = float(rg.loc[rg["is_repeated_guest"] == 0, "is_canceled"].mean())
            rate_repeat = float(rg.loc[rg["is_repeated_guest"] == 1, "is_canceled"].mean()) if (rg["is_repeated_guest"] == 1).any() else 0.0
            n_repeat = int((rg["is_repeated_guest"] == 1).sum())
            insights.append({
                "id": "repeated_guest",
                "category": "Tamu Langganan",
                "title": "Tamu langganan jarang membatalkan",
                "value": _pct(rate_repeat),
                "summary": (
                    f"Tamu yang sudah pernah menginap sebelumnya (n = {n_repeat:,}) "
                    f"hanya membatalkan {_pct(rate_repeat)} dari booking mereka, "
                    f"dibandingkan {_pct(rate_new)} pada tamu baru. "
                    "Ini hanya asosiasi observasional."
                ),
                "detail_href": "/probabilitas",
                "stat_note": f"n tamu langganan = {n_repeat:,}",
            })

    # 5. Permintaan Khusus (total_of_special_requests)
    if "total_of_special_requests" in work.columns:
        sr = work[["total_of_special_requests", "is_canceled"]].dropna()
        if len(sr) > 0:
            sr["total_of_special_requests"] = pd.to_numeric(
                sr["total_of_special_requests"], errors="coerce"
            )
            sr = sr.dropna()
            rate_zero = float(sr.loc[sr["total_of_special_requests"] == 0, "is_canceled"].mean()) if (sr["total_of_special_requests"] == 0).any() else 0.0
            rate_any = float(sr.loc[sr["total_of_special_requests"] > 0, "is_canceled"].mean()) if (sr["total_of_special_requests"] > 0).any() else 0.0
            insights.append({
                "id": "special_requests",
                "category": "Permintaan Khusus",
                "title": "Tanpa permintaan khusus lebih sering batal",
                "value": _pct(rate_zero),
                "summary": (
                    f"Booking tanpa permintaan khusus (0) memiliki tingkat pembatalan "
                    f"{_pct(rate_zero)}, sedangkan yang membuat permintaan khusus "
                    f"hanya {_pct(rate_any)}. "
                    "Ini hanya asosiasi observasional."
                ),
                "detail_href": "/eksplorasi-dataset",
                "stat_note": f"n = {len(sr):,}",
            })

    # 6. Segmen Pasar teratas
    if "market_segment" in work.columns:
        ms_grp = work.groupby("market_segment", observed=True)["is_canceled"]
        ms_rates: list[dict[str, Any]] = []
        for name, series in ms_grp:
            n = int(len(series))
            if n < 50:
                continue
            canceled = int((series == 1).sum())
            ms_rates.append({"segment": str(name), "rate": canceled / n if n else 0, "n": n})
        if ms_rates:
            ms_rates.sort(key=lambda x: x["rate"], reverse=True)
            top_ms = ms_rates[0]
            bot_ms = ms_rates[-1]
            insights.append({
                "id": "market_segment",
                "category": "Segmen Pasar",
                "title": f"Segmen '{top_ms['segment']}' paling sering membatalkan",
                "value": _pct(top_ms["rate"]),
                "summary": (
                    f"Dari segmen pasar yang signifikan secara ukuran, "
                    f"'{top_ms['segment']}' memiliki tingkat batal tertinggi "
                    f"({_pct(top_ms['rate'])}, n = {top_ms['n']:,}), "
                    f"sementara '{bot_ms['segment']}' terendah ({_pct(bot_ms['rate'])}). "
                    "Perbedaan ini bersifat observasional."
                ),
                "detail_href": "/probabilitas",
                "stat_note": f"Segmen n ≥ 50 | Total = {n_total:,}",
            })

    return insights
