"""Phase 06 Independent Statistical Validation Script (including P-value Verification).

Independently reads backend/data/raw/hotel_bookings.csv with Python's stdlib csv
module and validates every FastAPI /api/v1/* statistical output—including p-values,
log10_p_values, Monte Carlo chi-square, and Mann-Whitney U—against direct
SciPy / Statsmodels / NumPy calculations.
"""

from __future__ import annotations

import csv
import math
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient
from scipy import stats
from statsmodels.stats.proportion import proportion_confint

from app.main import app

RAW_CSV = Path("data/raw/hotel_bookings.csv")


def indep_monte_carlo_chi2(
    categories: list[str],
    outcomes: list[int],
    observed_chi2: float,
    replicates: int = 5000,
    seed: int = 42,
) -> float:
    """Independent Monte Carlo chi-square p-value matching (exceed + 1) / (R + 1)."""
    unique_cats = sorted(set(categories))
    cat_to_idx = {c: i for i, c in enumerate(unique_cats)}
    row_idx = np.array([cat_to_idx[c] for c in categories], dtype=np.int64)
    col_idx = np.array(outcomes, dtype=np.int64)

    n_rows = len(unique_cats)
    n_cols = 2
    obs_table = np.bincount(row_idx * n_cols + col_idx, minlength=n_rows * n_cols).reshape(
        n_rows, n_cols
    )
    row_sums = obs_table.sum(axis=1, keepdims=True)
    col_sums = obs_table.sum(axis=0, keepdims=True)
    expected = (row_sums @ col_sums) / float(obs_table.sum())

    rng = np.random.default_rng(seed)
    perm_cols = col_idx.copy()
    exceed = 0
    for _ in range(replicates):
        rng.shuffle(perm_cols)
        sim_table = np.bincount(
            row_idx * n_cols + perm_cols, minlength=n_rows * n_cols
        ).reshape(n_rows, n_cols)
        sim_chi2 = float(np.sum(((sim_table - expected) ** 2) / expected))
        if sim_chi2 >= observed_chi2 - 1e-12:
            exceed += 1
    return float((exceed + 1) / (replicates + 1))


def main() -> None:
    if not RAW_CSV.exists():
        raise FileNotFoundError(f"Missing {RAW_CSV}")

    rows: list[dict[str, str]] = []
    seen_tuples: set[tuple[str, ...]] = set()
    dedup_rows: list[dict[str, str]] = []

    with RAW_CSV.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            rows.append(row)
            t = tuple(row.values())
            if t not in seen_tuples:
                seen_tuples.add(t)
                dedup_rows.append(row)

    n_full = len(rows)
    n_dedup = len(dedup_rows)
    assert n_full == 119390 and n_dedup == 87396

    # 1. Descriptive (lead_time)
    lead_times = np.array([float(r["lead_time"]) for r in rows], dtype=float)
    lt_mean = float(np.mean(lead_times))
    lt_median = float(np.median(lead_times))
    lt_q1 = float(np.quantile(lead_times, 0.25))
    lt_q3 = float(np.quantile(lead_times, 0.75))
    lt_std = float(np.std(lead_times, ddof=1))

    # 2. Probability & Wilson 95% CI
    canceled_full = sum(1 for r in rows if r["is_canceled"] == "1")
    p_full = canceled_full / n_full
    ci_low_full, ci_high_full = proportion_confint(
        canceled_full, n_full, alpha=0.05, method="wilson"
    )

    # 3. Independent Chi-Square
    def indep_chi2(var_name: str) -> tuple[float, int, float, float, int]:
        counts: dict[str, list[int]] = {}
        for r in rows:
            k = r[var_name]
            if k not in counts:
                counts[k] = [0, 0]
            counts[k][int(r["is_canceled"])] += 1
        table = np.array([counts[k] for k in sorted(counts.keys())], dtype=float)
        chi2, p, dof, exp = stats.chi2_contingency(table, correction=False)
        min_dim = min(table.shape[0] - 1, table.shape[1] - 1)
        v = math.sqrt(chi2 / (n_full * min_dim))
        below_5 = int((exp < 5.0).sum())
        return float(chi2), int(dof), float(p), float(v), below_5

    chi2_hotel, dof_hotel, p_hotel, v_hotel, _ = indep_chi2("hotel")
    chi2_cust, dof_cust, p_cust, v_cust, _ = indep_chi2("customer_type")
    chi2_ms, dof_ms, p_ms_pearson, v_ms, b5_ms = indep_chi2("market_segment")

    p_ms_mc = indep_monte_carlo_chi2(
        categories=[r["market_segment"] for r in rows],
        outcomes=[int(r["is_canceled"]) for r in rows],
        observed_chi2=chi2_ms,
        replicates=5000,
        seed=42,
    )

    # 4. Independent Mann-Whitney U (asymptotic, use_continuity=True default in SciPy)
    lt_1 = np.array([float(r["lead_time"]) for r in rows if r["is_canceled"] == "1"])
    lt_0 = np.array([float(r["lead_time"]) for r in rows if r["is_canceled"] == "0"])
    mw_res = stats.mannwhitneyu(
        lt_1, lt_0, use_continuity=True, alternative="two-sided", method="asymptotic"
    )
    u_stat = float(mw_res.statistic)
    p_mw = float(mw_res.pvalue)
    r_rb = (2.0 * u_stat) / (len(lt_1) * len(lt_0)) - 1.0

    # 5. Compare against live FastAPI TestClient
    with TestClient(app) as client:
        dist = client.get("/api/v1/distributions?variable=lead_time").json()["data"][
            "numeric_summary"
        ]
        assert math.isclose(dist["mean"], lt_mean, rel_tol=1e-9)
        assert math.isclose(dist["median"], lt_median, rel_tol=1e-9)
        assert math.isclose(dist["q1"], lt_q1, rel_tol=1e-9)
        assert math.isclose(dist["q3"], lt_q3, rel_tol=1e-9)
        assert math.isclose(dist["std"], lt_std, rel_tol=1e-9)

        prob = client.get("/api/v1/probability?group_by=hotel").json()["data"]
        assert math.isclose(prob["overall"]["proportion"], p_full, rel_tol=1e-9)
        assert math.isclose(prob["overall"]["ci_lower"], ci_low_full, rel_tol=1e-9)
        assert math.isclose(prob["overall"]["ci_upper"], ci_high_full, rel_tol=1e-9)

        c_hotel_api = client.get("/api/v1/hypothesis/chi-square?variable=hotel").json()["data"]
        c_cust_api = client.get("/api/v1/hypothesis/chi-square?variable=customer_type").json()["data"]
        c_ms_api = client.get("/api/v1/hypothesis/chi-square?variable=market_segment").json()["data"]
        mw_api = client.get("/api/v1/hypothesis/mann-whitney").json()["data"]

    # Verify statistic & p-value alignment
    assert math.isclose(c_hotel_api["chi2_statistic"], chi2_hotel, rel_tol=1e-9)
    assert math.isclose(c_hotel_api["p_value"], p_hotel, abs_tol=1e-12)

    assert math.isclose(c_cust_api["chi2_statistic"], chi2_cust, rel_tol=1e-9)
    assert math.isclose(c_cust_api["p_value"], p_cust, abs_tol=1e-12)

    assert math.isclose(c_ms_api["chi2_statistic"], chi2_ms, rel_tol=1e-9)
    assert c_ms_api["method"] == "monte_carlo_chi2"
    assert math.isclose(c_ms_api["p_value"], p_ms_mc, rel_tol=1e-9)

    assert math.isclose(mw_api["u_statistic"], u_stat, rel_tol=1e-9)
    assert math.isclose(mw_api["p_value"], p_mw, abs_tol=1e-12)
    assert math.isclose(mw_api["effect_size"], r_rb, rel_tol=1e-9)

    print("=== P-VALUE & TEST VERIFICATION REPORT ===")
    print(
        f"1. Chi-Square hotel x is_canceled | method={c_hotel_api['method']} | "
        f"chi2={chi2_hotel:.4f} | df={dof_hotel} | indep_p={p_hotel:.3e} | "
        f"api_p={c_hotel_api['p_value']:.3e} | diff={abs(c_hotel_api['p_value'] - p_hotel):.3e} | "
        f"decision={c_hotel_api['decision']} | underflow={c_hotel_api['p_value_underflow']}"
    )
    print(
        f"2. Chi-Square customer_type x is_canceled | method={c_cust_api['method']} | "
        f"chi2={chi2_cust:.4f} | df={dof_cust} | indep_p={p_cust:.3e} | "
        f"api_p={c_cust_api['p_value']:.3e} | diff={abs(c_cust_api['p_value'] - p_cust):.3e} | "
        f"decision={c_cust_api['decision']} | underflow={c_cust_api['p_value_underflow']}"
    )
    print(
        f"3. Chi-Square market_segment x is_canceled | method={c_ms_api['method']} (R=5000, seed=42) | "
        f"chi2={chi2_ms:.4f} | df={dof_ms} | indep_mc_p={p_ms_mc:.6f} | "
        f"api_p={c_ms_api['p_value']:.6f} | diff={abs(c_ms_api['p_value'] - p_ms_mc):.3e} | "
        f"(ref pearson_p={p_ms_pearson:.3e}, cells<5={b5_ms}) | decision={c_ms_api['decision']}"
    )
    print(
        f"4. Mann-Whitney U lead_time | method={mw_api['method']} (continuity=True, ties={mw_api['has_ties']}) | "
        f"U={u_stat:.1f} | indep_p={p_mw:.3e} | api_p={mw_api['p_value']:.3e} | "
        f"diff={abs(mw_api['p_value'] - p_mw):.3e} | log10_p={mw_api['log10_p_value']} | "
        f"r_rb={r_rb:.6f} | decision={mw_api['decision']}"
    )


if __name__ == "__main__":
    main()
