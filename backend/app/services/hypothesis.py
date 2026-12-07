"""Hypothesis testing services: Chi-square independence & Mann-Whitney U."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
import pandas as pd
from scipy import stats

from app.data.loader import LEAKAGE_COLUMNS
from app.services.probability import StatisticalCalculationError

EXPLORATORY_VARIABLES: frozenset[str] = frozenset({"deposit_type", "market_segment"})
CONFIRMATORY_CHI_SQUARE_VARIABLES: frozenset[str] = frozenset({"hotel", "customer_type"})


def _monte_carlo_chi2_pvalue(
    row_labels: np.ndarray,
    col_labels: np.ndarray,
    observed_chi2: float,
    replicates: int = 5000,
    seed: int = 42,
) -> float:
    """Estimate Monte Carlo p-value by permuting outcome labels with fixed marginals."""
    rng = np.random.default_rng(seed)
    n_rows = int(row_labels.max()) + 1
    n_cols = int(col_labels.max()) + 1

    # Expected table under independence stays fixed across permutations
    observed_table = np.bincount(
        row_labels * n_cols + col_labels, minlength=n_rows * n_cols
    ).reshape(n_rows, n_cols)
    row_sums = observed_table.sum(axis=1, keepdims=True)
    col_sums = observed_table.sum(axis=0, keepdims=True)
    expected = (row_sums @ col_sums) / float(observed_table.sum())

    exceed_count = 0
    perm_cols = col_labels.copy()
    for _ in range(replicates):
        rng.shuffle(perm_cols)
        sim_table = np.bincount(
            row_labels * n_cols + perm_cols, minlength=n_rows * n_cols
        ).reshape(n_rows, n_cols)
        sim_chi2 = float(np.sum(((sim_table - expected) ** 2) / expected))
        if sim_chi2 >= observed_chi2 - 1e-12:
            exceed_count += 1

    return float((exceed_count + 1) / (replicates + 1))


def compute_chi_square(
    df: pd.DataFrame,
    variable: str,
    alpha: float = 0.05,
    *,
    monte_carlo_replicates: int = 5000,
    random_seed: int = 42,
) -> dict[str, Any]:
    """Run chi-square test of independence between `variable` and `is_canceled`.

    Checks expected cell frequencies, computes Cramer's V, and uses Fisher exact
    (for 2x2) or Monte Carlo chi-square (for r x c) when Pearson assumptions fail.
    """
    if not (0.0 < alpha < 1.0):
        raise StatisticalCalculationError("alpha must be between 0 and 1.")
    if variable in LEAKAGE_COLUMNS or variable == "is_canceled":
        raise StatisticalCalculationError(
            f"Variable '{variable}' cannot be used in chi-square explanatory testing."
        )
    if variable not in df.columns:
        raise StatisticalCalculationError(f"Variable '{variable}' not found in dataset.")

    total_before = int(len(df))
    complete_df = df.dropna(subset=[variable, "is_canceled"])
    n = int(len(complete_df))
    excluded_missing_count = total_before - n

    if n == 0:
        raise StatisticalCalculationError(
            f"No complete observations available for '{variable}' and 'is_canceled'."
        )

    contingency = pd.crosstab(
        complete_df[variable].astype(str),
        complete_df["is_canceled"].astype(int),
    )

    if contingency.shape[0] < 2 or contingency.shape[1] < 2:
        raise StatisticalCalculationError(
            "Degenerate contingency table: both variables must have at least 2 observed levels."
        )

    chi2_stat, p_val_pearson, dof, expected = stats.chi2_contingency(
        contingency.to_numpy(),
        correction=False,
    )

    expected_flat = expected.flatten()
    min_expected = float(expected_flat.min())
    cells_below_5 = int((expected_flat < 5.0).sum())
    cells_below_1 = int((expected_flat < 1.0).sum())
    pct_below_5 = float(cells_below_5 / len(expected_flat) * 100.0)

    assumption_warnings: list[str] = []
    method = "pearson_chi2"
    p_value = float(p_val_pearson)

    if cells_below_1 > 0 or pct_below_5 > 20.0:
        assumption_warnings.append(
            f"Sparse expected frequencies detected (min={min_expected:.2f}, "
            f"cells<5={cells_below_5}/{len(expected_flat)} [{pct_below_5:.1f}%], "
            f"cells<1={cells_below_1}). Pearson chi-square approximation may be unreliable."
        )
        if contingency.shape == (2, 2):
            _, p_val_fisher = stats.fisher_exact(contingency.to_numpy(), alternative="two-sided")
            p_value = float(p_val_fisher)
            method = "fisher_exact"
        else:
            row_codes = pd.Categorical(complete_df[variable].astype(str)).codes
            col_codes = pd.Categorical(complete_df["is_canceled"].astype(int)).codes
            p_value = _monte_carlo_chi2_pvalue(
                row_labels=row_codes,
                col_labels=col_codes,
                observed_chi2=float(chi2_stat),
                replicates=monte_carlo_replicates,
                seed=random_seed,
            )
            method = "monte_carlo_chi2"
    elif cells_below_5 > 0:
        assumption_warnings.append(
            f"{cells_below_5} cell(s) have expected frequency < 5 ({pct_below_5:.1f}% <= 20%)."
        )

    min_dim = min(contingency.shape[0] - 1, contingency.shape[1] - 1)
    cramers_v = float(math.sqrt(float(chi2_stat) / (n * min_dim))) if min_dim > 0 else 0.0

    row_labels = [str(idx) for idx in contingency.index.tolist()]
    col_labels = [str(col) for col in contingency.columns.tolist()]

    return {
        "variable_a": variable,
        "variable_b": "is_canceled",
        "is_exploratory": variable in EXPLORATORY_VARIABLES,
        "method": method,
        "row_labels": row_labels,
        "col_labels": col_labels,
        "observed": contingency.to_numpy().astype(int).tolist(),
        "expected": [[round(float(v), 4) for v in row] for row in expected.tolist()],
        "chi2_statistic": float(chi2_stat),
        "degrees_of_freedom": int(dof),
        "p_value": p_value,
        "alpha": float(alpha),
        "decision": "reject H0" if p_value < alpha else "fail to reject H0",
        "cramers_v": cramers_v,
        "assumption_warnings": assumption_warnings,
        "sample_size": n,
        "excluded_missing_count": excluded_missing_count,
    }


def _group_quartiles(values: np.ndarray) -> dict[str, Any]:
    """Compute sample size, median, Q1, Q3, and IQR for a numeric array."""
    q1 = float(np.quantile(values, 0.25))
    q3 = float(np.quantile(values, 0.75))
    return {
        "n": int(len(values)),
        "median": float(np.median(values)),
        "q1": q1,
        "q3": q3,
        "iqr": q3 - q1,
    }


def compute_mann_whitney(
    df: pd.DataFrame,
    target_metric: str = "lead_time",
    alternative: str = "two-sided",
    alpha: float = 0.05,
) -> dict[str, Any]:
    """Compare `target_metric` rank distributions between canceled and non-canceled."""
    if alternative not in {"two-sided", "less", "greater"}:
        raise StatisticalCalculationError(
            "alternative must be 'two-sided', 'less', or 'greater'."
        )
    if not (0.0 < alpha < 1.0):
        raise StatisticalCalculationError("alpha must be between 0 and 1.")
    if target_metric in LEAKAGE_COLUMNS or target_metric == "is_canceled":
        raise StatisticalCalculationError(
            f"Metric '{target_metric}' cannot be used in Mann-Whitney comparison."
        )
    if target_metric not in df.columns:
        raise StatisticalCalculationError(f"Metric '{target_metric}' not found in dataset.")

    total_before = int(len(df))
    work_df = df[[target_metric, "is_canceled"]].copy()
    work_df[target_metric] = pd.to_numeric(work_df[target_metric], errors="coerce")
    complete_df = work_df.dropna(subset=[target_metric, "is_canceled"])
    n_total = int(len(complete_df))
    excluded_missing_count = total_before - n_total

    canceled_vals = complete_df.loc[complete_df["is_canceled"] == 1, target_metric].to_numpy(
        dtype=float
    )
    not_canceled_vals = complete_df.loc[
        complete_df["is_canceled"] == 0, target_metric
    ].to_numpy(dtype=float)

    n1 = int(len(canceled_vals))
    n0 = int(len(not_canceled_vals))

    if n1 == 0 or n0 == 0:
        raise StatisticalCalculationError(
            f"Both outcome groups must be non-empty (is_canceled=1: n={n1}, is_canceled=0: n={n0})."
        )

    combined = np.concatenate([canceled_vals, not_canceled_vals])
    has_ties = bool(len(np.unique(combined)) < len(combined))

    # Match SciPy's 'auto' selection rule explicitly so we can report the exact method used
    method_used = "exact" if (max(n1, n0) <= 8 and not has_ties) else "asymptotic"

    res = stats.mannwhitneyu(
        x=canceled_vals,
        y=not_canceled_vals,
        alternative=alternative,
        method=method_used,
    )

    u_stat = float(res.statistic)
    p_value = float(res.pvalue)
    rank_biserial = float((2.0 * u_stat) / (n1 * n0) - 1.0)

    log10_p_value: float | None = None
    if p_value > 0.0:
        log10_p_value = float(math.log10(p_value))
    elif method_used == "asymptotic":
        mean_u = (n1 * n0) / 2.0
        sd_u = math.sqrt((n1 * n0 * (n1 + n0 + 1)) / 12.0)
        if sd_u > 0:
            z = abs(u_stat - mean_u) / sd_u
            log_sf = float(stats.norm.logsf(z))
            if alternative == "two-sided":
                log_sf += math.log(2.0)
            if math.isfinite(log_sf):
                log10_p_value = float(log_sf / math.log(10.0))

    return {
        "target_metric": target_metric,
        "groups": {
            "canceled": {"label": "is_canceled=1", **_group_quartiles(canceled_vals)},
            "not_canceled": {
                "label": "is_canceled=0",
                **_group_quartiles(not_canceled_vals),
            },
        },
        "u_statistic": u_stat,
        "p_value": p_value,
        "log10_p_value": log10_p_value,
        "alpha": float(alpha),
        "decision": "reject H0" if p_value < alpha else "fail to reject H0",
        "alternative": alternative,
        "method": method_used,
        "has_ties": has_ties,
        "effect_size": rank_biserial,
        "effect_size_definition": (
            "Korelasi rank-biserial r_rb = (2 * U_1) / (n_1 * n_0) - 1, dengan U_1 adalah "
            "statistik Mann-Whitney U untuk kelompok dibatalkan (is_canceled=1) dibandingkan "
            "tidak dibatalkan (is_canceled=0). Nilai positif menunjukkan reservasi yang "
            "dibatalkan cenderung memiliki peringkat lead_time lebih tinggi."
        ),
        "sample_size": n_total,
        "excluded_missing_count": excluded_missing_count,
    }
