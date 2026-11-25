"""Risk calculator endpoint: POST /api/v1/risk."""

from __future__ import annotations

from typing import Annotated, Any

import pandas as pd
from fastapi import APIRouter, Body, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.dependencies import get_dataset, utc_now
from app.services.probability import StatisticalCalculationError, compute_wilson_ci

router = APIRouter()

MIN_SAMPLE_WARNING = 30


class RiskInput(BaseModel):
    hotel: str | None = Field(None, description="'City Hotel' or 'Resort Hotel'")
    lead_time: int = Field(..., ge=0, le=1500, description="Lead time in days")
    deposit_type: str | None = Field(None)
    market_segment: str | None = Field(None)


@router.post("/risk")
def calculate_risk(
    df: Annotated[pd.DataFrame, Depends(get_dataset)],
    body: Annotated[RiskInput, Body()],
) -> dict[str, Any]:
    """Compute empirical cancellation probability for given booking profile.

    Filters dataset by: hotel (exact), deposit_type (exact), market_segment (exact),
    lead_time (±30 days window). Then returns proportion + Wilson 95% CI.
    """
    from app.data.loader import LEAKAGE_COLUMNS  # avoid circular at module load

    # Drop leakage columns
    work = df.drop(
        columns=[c for c in LEAKAGE_COLUMNS if c in df.columns], errors="ignore"
    ).copy()

    mask = pd.Series(True, index=work.index)
    applied: dict[str, Any] = {}

    # Categorical filters
    cat_filters = [
        ("hotel", body.hotel),
        ("deposit_type", body.deposit_type),
        ("market_segment", body.market_segment),
    ]
    for col, val in cat_filters:
        if val and col in work.columns:
            valid = set(work[col].dropna().astype(str).unique())
            if val not in valid:
                raise HTTPException(
                    status_code=400,
                    detail=f"Nilai '{val}' tidak valid untuk kolom '{col}'.",
                )
            mask &= work[col].astype(str) == val
            applied[col] = val

    # Lead time window ±30 days
    lt_min = max(0, body.lead_time - 30)
    lt_max = body.lead_time + 30
    if "lead_time" in work.columns:
        work["lead_time"] = pd.to_numeric(work["lead_time"], errors="coerce")
        mask &= work["lead_time"].notna() & (work["lead_time"] >= lt_min) & (work["lead_time"] <= lt_max)
    applied["lead_time_range"] = f"{lt_min}–{lt_max} hari"

    filtered = work.loc[mask]
    n = int(len(filtered))
    canceled = int((filtered["is_canceled"] == 1).sum()) if n > 0 else 0

    low_sample_warning: str | None = None
    if n < MIN_SAMPLE_WARNING:
        low_sample_warning = (
            f"Sampel terlalu sedikit (n = {n}). "
            "Perkiraan probabilitas kurang andal. "
            "Coba perluas kriteria filter."
        )

    try:
        ci = compute_wilson_ci(successes=canceled, trials=n, confidence_level=0.95)
    except StatisticalCalculationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    proportion = ci["proportion"] or 0.0
    if proportion < 0.30:
        risk_level = "rendah"
        risk_badge = "Rendah"
    elif proportion < 0.50:
        risk_level = "sedang"
        risk_badge = "Sedang"
    else:
        risk_level = "tinggi"
        risk_badge = "Tinggi"

    plain_summary = (
        f"Dari {n:,} booking historis yang mirip profil ini, "
        f"{canceled:,} dibatalkan."
    ) if n >= MIN_SAMPLE_WARNING else low_sample_warning or ""

    return {
        "sample_size": n,
        "excluded_missing_count": 0,
        "filters_applied": applied,
        "generated_at": utc_now(),
        "data": {
            "trials": n,
            "canceled": canceled,
            "proportion": proportion,
            "risk_level": risk_level,
            "risk_badge": risk_badge,
            "plain_summary": plain_summary,
            "low_sample_warning": low_sample_warning,
            "wilson_ci": ci,
            "methodological_note": (
                "Probabilitas bersyarat dari data historis observasional "
                "(Jul 2015 – Agu 2017). Bukan prediksi machine learning. "
                "Asosiasi tidak membuktikan sebab-akibat."
            ),
        },
    }
