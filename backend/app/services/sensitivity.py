"""Sensitivity analysis comparing full dataset vs temporary deduplicated view."""

from __future__ import annotations

from typing import Any

import pandas as pd

from app.core.formatting import format_p_value_info
from app.data.loader import get_temporary_deduplicated
from app.services.hypothesis import compute_chi_square, compute_mann_whitney
from app.services.probability import compute_cancellation_probabilities


def _run_core_suite(df: pd.DataFrame) -> dict[str, Any]:
    """Run core probability, chi-square, and Mann-Whitney analyses on a DataFrame."""
    prob_hotel = compute_cancellation_probabilities(df, group_by="hotel")
    chi2_hotel = compute_chi_square(df, variable="hotel")
    chi2_customer = compute_chi_square(df, variable="customer_type")
    mw_lead_time = compute_mann_whitney(df, target_metric="lead_time")

    return {
        "sample_size": int(len(df)),
        "overall_cancellation": prob_hotel["overall"],
        "by_hotel": prob_hotel["groups"],
        "chi_square_hotel": {
            "method": chi2_hotel["method"],
            "chi2_statistic": chi2_hotel["chi2_statistic"],
            "p_value": chi2_hotel["p_value"],
            "cramers_v": chi2_hotel["cramers_v"],
            "decision": chi2_hotel["decision"],
        },
        "chi_square_customer_type": {
            "method": chi2_customer["method"],
            "chi2_statistic": chi2_customer["chi2_statistic"],
            "p_value": chi2_customer["p_value"],
            "cramers_v": chi2_customer["cramers_v"],
            "decision": chi2_customer["decision"],
        },
        "mann_whitney_lead_time": {
            "method": mw_lead_time["method"],
            "u_statistic": mw_lead_time["u_statistic"],
            "p_value": mw_lead_time["p_value"],
            "effect_size": mw_lead_time["effect_size"],
            "canceled_median": mw_lead_time["groups"]["canceled"]["median"],
            "canceled_iqr": mw_lead_time["groups"]["canceled"]["iqr"],
            "not_canceled_median": mw_lead_time["groups"]["not_canceled"]["median"],
            "not_canceled_iqr": mw_lead_time["groups"]["not_canceled"]["iqr"],
            "decision": mw_lead_time["decision"],
        },
    }


def run_duplicate_sensitivity_analysis(df: pd.DataFrame) -> dict[str, Any]:
    """Compare core statistical results with and without exact duplicate rows.

    Does not mutate the input DataFrame or permanently delete duplicates.
    """
    dedup_df, dedup_info = get_temporary_deduplicated(df)

    return {
        "deduplication_info": dedup_info,
        "methodological_note": (
            "Sensitivity comparison only; exact duplicates are retained in the primary "
            "dataset because no unique reservation ID exists to distinguish group/repeated "
            "bookings from technical duplicates. Exact duplicates may violate observation "
            "independence assumptions and inflate sample size / test statistics."
        ),
        "full_dataset": _run_core_suite(df),
        "deduplicated_temporary": _run_core_suite(dedup_df),
    }


def _enrich_suite_pvalues(suite: dict[str, Any]) -> dict[str, Any]:
    """Attach underflow-safe p-value display and log10 precision to sensitivity suite."""
    enriched = dict(suite)
    for key, dof_approx in (("chi_square_hotel", 1), ("chi_square_customer_type", 3)):
        test_res = dict(enriched[key])
        p_info = format_p_value_info(
            test_res["p_value"],
            chi2_stat=test_res["chi2_statistic"],
            dof=dof_approx,
        )
        test_res.update(p_info)
        enriched[key] = test_res

    mw = dict(enriched["mann_whitney_lead_time"])
    mw.update(format_p_value_info(mw["p_value"]))
    enriched["mann_whitney_lead_time"] = mw
    return enriched


def compute_duplicate_sensitivity_report(df: pd.DataFrame) -> dict[str, Any]:
    """Build full sensitivity report including enriched p-values and differences."""
    raw_res = run_duplicate_sensitivity_analysis(df)
    full_suite = _enrich_suite_pvalues(raw_res["full_dataset"])
    dedup_suite = _enrich_suite_pvalues(raw_res["deduplicated_temporary"])

    differences = {
        "sample_size_diff": full_suite["sample_size"] - dedup_suite["sample_size"],
        "overall_proportion_diff": (
            (full_suite["overall_cancellation"]["proportion"] or 0.0)
            - (dedup_suite["overall_cancellation"]["proportion"] or 0.0)
        ),
        "chi_square_hotel_cramers_v_diff": (
            full_suite["chi_square_hotel"]["cramers_v"]
            - dedup_suite["chi_square_hotel"]["cramers_v"]
        ),
        "chi_square_customer_type_cramers_v_diff": (
            full_suite["chi_square_customer_type"]["cramers_v"]
            - dedup_suite["chi_square_customer_type"]["cramers_v"]
        ),
        "mann_whitney_effect_size_diff": (
            full_suite["mann_whitney_lead_time"]["effect_size"]
            - dedup_suite["mann_whitney_lead_time"]["effect_size"]
        ),
    }

    return {
        "deduplication_info": raw_res["deduplication_info"],
        "methodological_note": raw_res["methodological_note"],
        "full_dataset": full_suite,
        "deduplicated_temporary": dedup_suite,
        "differences": differences,
    }
