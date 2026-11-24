"""Statistical formatting helpers (p-value underflow protection and display)."""

from __future__ import annotations

import math
from typing import Any

from scipy import stats


def format_p_value_info(
    p_value: float,
    *,
    chi2_stat: float | None = None,
    dof: int | None = None,
    log10_p_value: float | None = None,
) -> dict[str, Any]:
    """Build p-value display and log10 representation without claiming exact zero.

    When float64 underflow produces p_value == 0.0, preserves `p_value_underflow=True`
    and formats `p_value_display` as `"p < 0,001"`. Accepts a precomputed
    `log10_p_value` from statistical services or computes chi2 logsf if provided.
    """
    underflow = p_value <= 0.0
    log10_p: float | None = log10_p_value

    if log10_p is None:
        if not underflow:
            log10_p = float(math.log10(p_value))
        elif chi2_stat is not None and dof is not None and dof > 0:
            log_sf = float(stats.chi2.logsf(chi2_stat, dof))
            if math.isfinite(log_sf):
                log10_p = float(log_sf / math.log(10.0))

    if p_value < 0.001:
        display = "p < 0,001"
    else:
        display = f"p = {p_value:.4f}".replace(".", ",")

    return {
        "p_value": float(p_value),
        "p_value_display": display,
        "log10_p_value": log10_p,
        "p_value_underflow": underflow,
    }
