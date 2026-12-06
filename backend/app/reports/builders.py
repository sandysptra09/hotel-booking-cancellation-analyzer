"""Report content builders for the Excel/PDF export.

Every builder calls the existing API handler functions, so an exported number is
always the number the dashboard shows. Builders only select, label and phrase
results; they never compute inferential statistics themselves.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field, replace
from typing import Any, Literal

import pandas as pd
from fastapi import HTTPException, Request

from app.api.dependencies import GroupByVariable, apply_safe_filters, utc_now
from app.api.v1 import dataset, distributions, hypothesis, insights, overview, probability, risk
from app.api.v1 import sensitivity as sensitivity_api
from app.data.loader import LEAKAGE_COLUMNS
from app.services.filters import FilterParams

ColKind = Literal["text", "int", "pct", "dec1", "dec2", "dec3", "dec4"]

ALPHA = 0.05

VARIABLE_LABELS = {
    "hotel": "Jenis hotel",
    "customer_type": "Tipe pelanggan",
    "deposit_type": "Jenis deposit",
    "market_segment": "Segmen pasar",
}

FILTER_LABELS = {
    "hotel": "Jenis hotel",
    "is_canceled": "Status pembatalan",
    "customer_type": "Tipe pelanggan",
    "deposit_type": "Jenis deposit",
    "market_segment": "Segmen pasar",
    "lead_time_min": "Lead time minimum (hari)",
    "lead_time_max": "Lead time maksimum (hari)",
}

ANOMALY_LABELS = {
    "total_rows": ("Jumlah baris yang diperiksa", "Basis pemeriksaan kualitas data."),
    "negative_adr_count": ("ADR bernilai negatif", "Tarif harian rata-rata di bawah 0; tetap disimpan apa adanya."),
    "zero_total_guests_count": (
        "Reservasi tanpa tamu",
        "adults + children + babies = 0; tetap disimpan apa adanya.",
    ),
    "exact_duplicate_extra_rows": (
        "Baris duplikat persis (kelebihan)",
        "Tidak dihapus; dampaknya dievaluasi lewat analisis sensitivitas.",
    ),
}

OBSERVATIONAL_NOTE = (
    "Data historis observasional (Juli 2015 sampai Agustus 2017). Asosiasi statistik "
    "tidak membuktikan hubungan sebab-akibat."
)
OUTCOME_NOTE = "Outcome: is_canceled (1 = dibatalkan, 0 = tidak dibatalkan)."
LEAKAGE_NOTE = (
    "Kolom reservation_status dan reservation_status_date tidak dipakai sebagai variabel "
    "penjelas karena mencatat atau terjadi setelah outcome."
)


@dataclass
class Table:
    title: str
    sheet: str  # Excel sheet name, max 31 characters
    columns: list[tuple[str, ColKind]]
    rows: list[list[Any]]
    note: str | None = None
    in_excel: bool = True


@dataclass
class Chart:
    title: str
    x_label: str
    y_label: str
    labels: list[str]
    values: list[float]
    kind: ColKind = "int"


@dataclass
class Section:
    heading: str
    paragraphs: list[str] = field(default_factory=list)
    facts: list[tuple[str, str]] = field(default_factory=list)
    charts: list[Chart] = field(default_factory=list)
    tables: list[Table] = field(default_factory=list)


@dataclass
class Report:
    slug: str
    title: str
    purpose: str
    sample_size: int
    filters_text: str
    generated_at: str
    key_findings: list[str]
    sections: list[Section]
    notes: list[str]
    data_frame: pd.DataFrame | None = None  # full rows, Excel only


# ---------------------------------------------------------------------------
# Formatting (Indonesian number style: 1.234,5)
# ---------------------------------------------------------------------------


def _swap_separators(text: str) -> str:
    return text.replace(",", "_").replace(".", ",").replace("_", ".")


def fmt(value: Any, kind: ColKind = "text") -> str:
    """Format a value for human reading; missing values become an en dash."""
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return "–"
    if kind == "int":
        return _swap_separators(f"{int(value):,}")
    if kind == "pct":
        return _swap_separators(f"{float(value) * 100:,.1f}") + "%"
    if kind.startswith("dec"):
        return _swap_separators(f"{float(value):,.{int(kind[3:])}f}")
    return str(value)


def _decision(decision: str) -> str:
    return "Tolak H0" if decision == "reject H0" else "Gagal menolak H0"


def _cramers_label(v: float) -> str:
    # Same thresholds the dashboard uses, so report wording matches the UI.
    if v < 0.1:
        return "sangat lemah"
    if v < 0.3:
        return "lemah"
    if v < 0.5:
        return "sedang"
    return "kuat"


def _rank_biserial_label(r: float) -> str:
    r = abs(r)
    if r < 0.1:
        return "sangat kecil"
    if r < 0.3:
        return "kecil"
    if r < 0.5:
        return "sedang"
    return "besar"


def _filters_text(applied: dict[str, Any]) -> str:
    if not applied:
        return "Tanpa filter (seluruh data)"
    parts = []
    for key, value in applied.items():
        if key == "is_canceled":
            value = "Dibatalkan" if int(value) == 1 else "Tidak dibatalkan"
        parts.append(f"{FILTER_LABELS.get(key, key)}: {value}")
    return "; ".join(parts)


def _without_outcome(filters: FilterParams) -> FilterParams:
    return replace(filters, is_canceled=None)


def _outcome_filter_note(filters: FilterParams) -> list[str]:
    if filters.is_canceled is None:
        return []
    return [
        "Filter status pembatalan diabaikan pada uji ini karena perbandingan memerlukan "
        "kedua kelompok outcome (dibatalkan dan tidak dibatalkan)."
    ]


def _require_rows(n: int) -> None:
    if n == 0:
        raise HTTPException(
            status_code=422,
            detail="Tidak ada data yang cocok dengan filter aktif; laporan tidak dibuat.",
        )


# ---------------------------------------------------------------------------
# Builders, one per dashboard page
# ---------------------------------------------------------------------------


def build_overview(df: pd.DataFrame, filters: FilterParams) -> Report:
    res = overview.get_overview(df, filters)
    d = res["data"]
    n = d["total_bookings"]
    _require_rows(n)

    findings = [
        f"Dari {fmt(n, 'int')} reservasi, {fmt(d['canceled_bookings'], 'int')} dibatalkan "
        f"(tingkat pembatalan {fmt(d['cancellation_rate'], 'pct')})."
    ]
    hotels = d["hotel_breakdown"]
    if len(hotels) >= 2:
        top = max(hotels, key=lambda h: h["cancellation_rate"])
        low = min(hotels, key=lambda h: h["cancellation_rate"])
        findings.append(
            f"{top['hotel']} memiliki tingkat pembatalan tertinggi ({fmt(top['cancellation_rate'], 'pct')}), "
            f"dibandingkan {low['hotel']} ({fmt(low['cancellation_rate'], 'pct')})."
        )
    dup = d["anomalies"].get("exact_duplicate_extra_rows", 0)
    if dup:
        findings.append(
            f"Terdapat {fmt(dup, 'int')} baris duplikat persis yang tetap disertakan dalam perhitungan."
        )

    composition = Section(
        heading="Komposisi reservasi",
        facts=[
            ("Total reservasi", fmt(n, "int")),
            ("Dibatalkan", fmt(d["canceled_bookings"], "int")),
            ("Tidak dibatalkan", fmt(d["not_canceled_bookings"], "int")),
            ("Tingkat pembatalan", fmt(d["cancellation_rate"], "pct")),
            ("Periode tanggal kedatangan", f"{fmt(d['arrival_date_min'])} s.d. {fmt(d['arrival_date_max'])}"),
        ],
        charts=[
            Chart(
                title="Tingkat pembatalan per jenis hotel",
                x_label="Jenis hotel",
                y_label="Tingkat pembatalan (%)",
                labels=[h["hotel"] for h in hotels],
                values=[h["cancellation_rate"] for h in hotels],
                kind="pct",
            )
        ],
        tables=[
            Table(
                title="Reservasi per jenis hotel",
                sheet="Per Hotel",
                columns=[
                    ("Jenis hotel", "text"),
                    ("Total reservasi", "int"),
                    ("Dibatalkan", "int"),
                    ("Tidak dibatalkan", "int"),
                    ("Tingkat pembatalan", "pct"),
                ],
                rows=[
                    [
                        h["hotel"],
                        h["total_bookings"],
                        h["canceled_bookings"],
                        h["not_canceled_bookings"],
                        h["cancellation_rate"],
                    ]
                    for h in hotels
                ],
            )
        ],
    )
    quality = Section(
        heading="Catatan kualitas data",
        paragraphs=["Indikator berikut dihitung pada data yang sama dengan filter aktif."],
        tables=[
            Table(
                title="Indikator kualitas data",
                sheet="Kualitas Data",
                columns=[("Indikator", "text"), ("Jumlah baris", "int"), ("Penanganan", "text")],
                rows=[
                    [ANOMALY_LABELS.get(k, (k, ""))[0], v, ANOMALY_LABELS.get(k, (k, ""))[1]]
                    for k, v in d["anomalies"].items()
                ],
            )
        ],
    )
    return Report(
        slug="ringkasan",
        title="Laporan Ringkasan Pembatalan Reservasi",
        purpose="Gambaran umum jumlah reservasi, tingkat pembatalan, dan kualitas data.",
        sample_size=n,
        filters_text=_filters_text(res["filters_applied"]),
        generated_at=res["generated_at"],
        key_findings=findings,
        sections=[composition, quality],
        notes=[OUTCOME_NOTE, OBSERVATIONAL_NOTE, LEAKAGE_NOTE],
    )


def build_insights(df: pd.DataFrame) -> Report:
    res = insights.get_insights(df)
    items = res["data"]["insights"]
    table = Table(
        title="Temuan utama dari seluruh dataset",
        sheet="Insight",
        columns=[
            ("No.", "int"),
            ("Kategori", "text"),
            ("Temuan", "text"),
            ("Nilai", "text"),
            ("Penjelasan", "text"),
            ("Basis data", "text"),
        ],
        rows=[
            [i, it["category"], it["title"], it["value"], it["summary"], it["stat_note"]]
            for i, it in enumerate(items, start=1)
        ],
    )
    return Report(
        slug="insight",
        title="Laporan Insight Utama",
        purpose="Temuan paling menonjol tentang pola pembatalan, dalam bahasa sederhana.",
        sample_size=res["sample_size"],
        filters_text="Tanpa filter (seluruh data); insight selalu dihitung dari dataset lengkap.",
        generated_at=res["generated_at"],
        key_findings=[f"{it['title']} ({it['value']})." for it in items],
        sections=[Section(heading="Daftar insight", tables=[table])],
        notes=[OUTCOME_NOTE, OBSERVATIONAL_NOTE, LEAKAGE_NOTE],
    )


def build_probability(df: pd.DataFrame, filters: FilterParams, confidence_level: float) -> Report:
    safe = _without_outcome(filters)
    cl_text = f"{round(confidence_level * 100)}%"
    first = probability.get_probability(df, safe, GroupByVariable.hotel, confidence_level)
    overall = first["data"]["overall"]
    _require_rows(overall["trials"])

    findings = [
        f"Peluang pembatalan keseluruhan P(C) = {fmt(overall['proportion'], 'pct')} "
        f"(CI {cl_text}: {fmt(overall['ci_lower'], 'pct')} sampai {fmt(overall['ci_upper'], 'pct')}; "
        f"n = {fmt(overall['trials'], 'int')})."
    ]
    sections = [
        Section(
            heading="Peluang pembatalan keseluruhan",
            facts=[
                ("Jumlah reservasi (n)", fmt(overall["trials"], "int")),
                ("Dibatalkan", fmt(overall["successes"], "int")),
                ("P(C)", fmt(overall["proportion"], "pct")),
                (f"Wilson CI {cl_text}", f"{fmt(overall['ci_lower'], 'pct')} sampai {fmt(overall['ci_upper'], 'pct')}"),
            ],
        )
    ]

    for var in GroupByVariable:
        label = VARIABLE_LABELS[var.value]
        exploratory = var.value in ("deposit_type", "market_segment")
        heading = f"Peluang pembatalan menurut {label.lower()}" + (" (eksploratori)" if exploratory else "")
        try:
            groups = probability.get_probability(df, safe, var, confidence_level)["data"]["groups"]
        except HTTPException as exc:
            sections.append(Section(heading=heading, paragraphs=[f"Tidak dapat dihitung: {exc.detail}"]))
            continue

        paragraphs = []
        available = [g for g in groups if g["available"] and g["proportion"] is not None]
        if len(available) >= 2:
            top = max(available, key=lambda g: g["proportion"])
            low = min(available, key=lambda g: g["proportion"])
            paragraphs.append(
                f"Peluang batal tertinggi ada pada {top['group']} ({fmt(top['proportion'], 'pct')}, "
                f"n = {fmt(top['trials'], 'int')}) dan terendah pada {low['group']} "
                f"({fmt(low['proportion'], 'pct')}, n = {fmt(low['trials'], 'int')})."
            )
            if var.value in ("hotel", "customer_type"):
                findings.append(
                    f"Menurut {label.lower()}: tertinggi {top['group']} ({fmt(top['proportion'], 'pct')}), "
                    f"terendah {low['group']} ({fmt(low['proportion'], 'pct')})."
                )
        try:
            chi = hypothesis.get_chi_square(df, safe, var, ALPHA)["data"]
            paragraphs.append(
                f"Uji chi-square independensi: {chi['p_value_display']}, Cramér's V = "
                f"{fmt(chi['cramers_v'], 'dec3')} (asosiasi {_cramers_label(chi['cramers_v'])}); "
                f"keputusan: {_decision(chi['decision'])} pada alpha = 0,05."
            )
        except HTTPException as exc:
            paragraphs.append(f"Uji chi-square tidak dapat dihitung: {exc.detail}")
        if exploratory:
            paragraphs.append(
                "Variabel ini bersifat eksploratori, bukan hipotesis utama; tafsirkan dengan hati-hati."
            )

        sections.append(
            Section(
                heading=heading,
                paragraphs=paragraphs,
                charts=[
                    Chart(
                        title=f"P(batal | {label.lower()})",
                        x_label=label,
                        y_label="Peluang batal (%)",
                        labels=[g["group"] for g in available],
                        values=[g["proportion"] for g in available],
                        kind="pct",
                    )
                ],
                tables=[
                    Table(
                        title=f"P(batal) per kategori {label.lower()}, Wilson CI {cl_text}",
                        sheet=f"Per {label}"[:31],
                        columns=[
                            ("Kategori", "text"),
                            ("n", "int"),
                            ("Dibatalkan", "int"),
                            ("P(batal)", "pct"),
                            ("CI bawah", "pct"),
                            ("CI atas", "pct"),
                            ("Catatan", "text"),
                        ],
                        rows=[
                            [
                                g["group"],
                                g["trials"],
                                g["successes"],
                                g["proportion"],
                                g["ci_lower"],
                                g["ci_upper"],
                                g.get("warning") or "",
                            ]
                            for g in groups
                        ],
                    )
                ],
            )
        )

    return Report(
        slug="probabilitas",
        title="Laporan Analisis Probabilitas Pembatalan",
        purpose=(
            "Peluang pembatalan empiris keseluruhan P(C) dan bersyarat P(C | G) "
            f"beserta Wilson confidence interval {cl_text}."
        ),
        sample_size=overall["trials"],
        filters_text=_filters_text(first["filters_applied"]),
        generated_at=first["generated_at"],
        key_findings=findings,
        sections=sections,
        notes=[
            OUTCOME_NOTE,
            "Interval kepercayaan memakai metode Wilson score; kategori dengan n kecil memiliki interval lebar.",
            "p-value tidak dikoreksi untuk pengujian berganda.",
            *_outcome_filter_note(filters),
            OBSERVATIONAL_NOTE,
        ],
    )


def _chi_interpretation(var_label: str, chi: dict[str, Any]) -> str:
    strength = _cramers_label(chi["cramers_v"])
    v = fmt(chi["cramers_v"], "dec3")
    if chi["decision"] == "reject H0":
        return (
            f"Ada asosiasi antara {var_label.lower()} dan pembatalan ({chi['p_value_display']}). "
            f"Kekuatan asosiasi tergolong {strength} (Cramér's V = {v}). "
            "Signifikan secara statistik belum tentu berarti besar secara praktis."
        )
    return (
        f"Belum cukup bukti adanya asosiasi antara {var_label.lower()} dan pembatalan "
        f"({chi['p_value_display']}, Cramér's V = {v})."
    )


def build_hypothesis(df: pd.DataFrame, filters: FilterParams) -> Report:
    safe = _without_outcome(filters)
    summary_rows: list[list[Any]] = []
    detail_sections: list[Section] = []
    findings: list[str] = []
    sample_size = 0
    filters_text = _filters_text({})
    generated_at = utc_now()

    for var in GroupByVariable:
        label = VARIABLE_LABELS[var.value]
        try:
            res = hypothesis.get_chi_square(df, safe, var, ALPHA)
        except HTTPException as exc:
            detail_sections.append(
                Section(heading=f"Chi-square: {label.lower()}", paragraphs=[f"Tidak dapat dihitung: {exc.detail}"])
            )
            continue
        chi = res["data"]
        sample_size = max(sample_size, res["sample_size"])
        filters_text = _filters_text(res["filters_applied"])
        generated_at = res["generated_at"]
        status = "Eksploratori" if chi["is_exploratory"] else "Utama"
        summary_rows.append(
            [
                label,
                status,
                chi["chi2_statistic"],
                chi["degrees_of_freedom"],
                chi["p_value_display"],
                chi["cramers_v"],
                _cramers_label(chi["cramers_v"]),
                _decision(chi["decision"]),
            ]
        )
        if not chi["is_exploratory"]:
            findings.append(_chi_interpretation(label, chi))

        col_idx = {c: i for i, c in enumerate(chi["col_labels"])}
        i0, i1 = col_idx.get("0", 0), col_idx.get("1", 1)
        observed_rows = []
        for name, obs in zip(chi["row_labels"], chi["observed"]):
            total = obs[i0] + obs[i1]
            observed_rows.append([name, obs[i0], obs[i1], total, obs[i1] / total if total else None])
        expected_rows = [[name, exp[i0], exp[i1]] for name, exp in zip(chi["row_labels"], chi["expected"])]
        min_expected = min(min(r[1], r[2]) for r in expected_rows)

        paragraphs = [_chi_interpretation(label, chi)]
        if chi["is_exploratory"]:
            paragraphs.append("Variabel eksploratori: bukan hipotesis utama, tafsirkan dengan hati-hati.")
        paragraphs.extend(chi["assumption_warnings"])

        detail_sections.append(
            Section(
                heading=f"Chi-square: {label.lower()} x status pembatalan",
                paragraphs=paragraphs,
                facts=[
                    ("H0", f"{label} dan status pembatalan saling independen"),
                    ("Metode", chi["method"]),
                    ("Statistik chi-square", f"{fmt(chi['chi2_statistic'], 'dec2')} (df = {chi['degrees_of_freedom']})"),
                    ("p-value", chi["p_value_display"]),
                    ("Cramér's V", f"{fmt(chi['cramers_v'], 'dec4')} ({_cramers_label(chi['cramers_v'])})"),
                    ("Frekuensi harapan terkecil", fmt(min_expected, "dec1")),
                    ("Keputusan (alpha = 0,05)", _decision(chi["decision"])),
                ],
                tables=[
                    Table(
                        title=f"Frekuensi observasi: {label.lower()}",
                        sheet=f"Observasi {label}"[:31],
                        columns=[
                            ("Kategori", "text"),
                            ("Tidak dibatalkan", "int"),
                            ("Dibatalkan", "int"),
                            ("Total", "int"),
                            ("% dibatalkan", "pct"),
                        ],
                        rows=observed_rows,
                    ),
                    Table(
                        title=f"Frekuensi harapan (jika H0 benar): {label.lower()}",
                        sheet=f"Harapan {label}"[:31],
                        columns=[("Kategori", "text"), ("Tidak dibatalkan", "dec1"), ("Dibatalkan", "dec1")],
                        rows=expected_rows,
                    ),
                ],
            )
        )

    if not summary_rows:
        raise HTTPException(status_code=422, detail="Uji chi-square tidak dapat dihitung untuk filter aktif.")

    sens = sensitivity_api.get_duplicate_sensitivity(df)["data"]
    full, dedup, diff = sens["full_dataset"], sens["deduplicated_temporary"], sens["differences"]
    sensitivity_rows = [
        ["Jumlah baris (n)", full["sample_size"], dedup["sample_size"], diff["sample_size_diff"]],
        [
            "P(batal) keseluruhan",
            full["overall_cancellation"]["proportion"],
            dedup["overall_cancellation"]["proportion"],
            diff["overall_proportion_diff"],
        ],
        [
            "Cramér's V: jenis hotel",
            full["chi_square_hotel"]["cramers_v"],
            dedup["chi_square_hotel"]["cramers_v"],
            diff["chi_square_hotel_cramers_v_diff"],
        ],
        [
            "Cramér's V: tipe pelanggan",
            full["chi_square_customer_type"]["cramers_v"],
            dedup["chi_square_customer_type"]["cramers_v"],
            diff["chi_square_customer_type_cramers_v_diff"],
        ],
        [
            "Rank-biserial r: lead time",
            full["mann_whitney_lead_time"]["effect_size"],
            dedup["mann_whitney_lead_time"]["effect_size"],
            diff["mann_whitney_effect_size_diff"],
        ],
    ]
    same_decisions = all(
        full[k]["decision"] == dedup[k]["decision"]
        for k in ("chi_square_hotel", "chi_square_customer_type", "mann_whitney_lead_time")
    )
    sensitivity = Section(
        heading="Analisis sensitivitas terhadap baris duplikat",
        paragraphs=[
            "Analisis ini selalu memakai dataset lengkap tanpa filter. Hasil utama dihitung ulang "
            "setelah baris duplikat persis dihapus sementara, lalu dibandingkan.",
            (
                "Keputusan uji (tolak/gagal menolak H0) sama pada kedua versi data."
                if same_decisions
                else "Ada keputusan uji yang berubah setelah duplikat dihapus; periksa tabel."
            ),
            sens["methodological_note"],
        ],
        tables=[
            Table(
                title="Perbandingan dataset penuh vs tanpa duplikat",
                sheet="Sensitivitas Duplikat",
                columns=[
                    ("Metrik", "text"),
                    ("Dataset penuh", "dec4"),
                    ("Tanpa duplikat", "dec4"),
                    ("Selisih", "dec4"),
                ],
                rows=sensitivity_rows,
                note="Baris pertama (n) adalah jumlah baris; baris lain adalah proporsi atau ukuran efek.",
            )
        ],
    )
    findings.append(
        "Hasil tidak berubah arah setelah duplikat dihapus."
        if same_decisions
        else "Sebagian keputusan uji berubah setelah duplikat dihapus."
    )

    summary = Section(
        heading="Ringkasan uji independensi chi-square",
        paragraphs=["Setiap baris menguji apakah kategori variabel dan status pembatalan saling independen."],
        tables=[
            Table(
                title="Hasil uji chi-square per variabel",
                sheet="Ringkasan Uji",
                columns=[
                    ("Variabel", "text"),
                    ("Status", "text"),
                    ("Chi-square", "dec2"),
                    ("df", "int"),
                    ("p-value", "text"),
                    ("Cramér's V", "dec4"),
                    ("Kekuatan", "text"),
                    ("Keputusan", "text"),
                ],
                rows=summary_rows,
            )
        ],
    )
    return Report(
        slug="uji-hipotesis",
        title="Laporan Uji Hipotesis dan Analisis Sensitivitas",
        purpose="Uji independensi chi-square dengan Cramér's V, serta dampak baris duplikat terhadap hasil.",
        sample_size=sample_size,
        filters_text=filters_text,
        generated_at=generated_at,
        key_findings=findings,
        sections=[summary, *detail_sections, sensitivity],
        notes=[
            OUTCOME_NOTE,
            "Tingkat signifikansi alpha = 0,05. p-value tidak dikoreksi untuk pengujian berganda.",
            "Cramér's V: < 0,1 sangat lemah; 0,1 sampai < 0,3 lemah; 0,3 sampai < 0,5 sedang; >= 0,5 kuat.",
            *_outcome_filter_note(filters),
            OBSERVATIONAL_NOTE,
        ],
    )


def build_lead_time(df: pd.DataFrame, filters: FilterParams) -> Report:
    dist = distributions.get_distributions(df, filters, distributions.DistributionVariable.lead_time, 20)
    s = dist["data"]["numeric_summary"]
    _require_rows(s["sample_size"])
    bins = dist["data"]["bins"] or []
    total = sum(b["count"] for b in bins)

    descriptive = Section(
        heading="Statistik deskriptif lead time",
        paragraphs=["Lead time adalah selisih hari antara tanggal pemesanan dan tanggal kedatangan."],
        facts=[("Jumlah data (n)", fmt(s["sample_size"], "int")), ("Data hilang", fmt(s["missing_count"], "int"))],
        tables=[
            Table(
                title="Ringkasan lead time (hari)",
                sheet="Deskriptif",
                columns=[("Statistik", "text"), ("Nilai (hari)", "dec1")],
                rows=[
                    ["Rata-rata", s["mean"]],
                    ["Simpangan baku (ddof = 1)", s["std"]],
                    ["Minimum", s["min"]],
                    ["Kuartil 1 (Q1)", s["q1"]],
                    ["Median", s["median"]],
                    ["Kuartil 3 (Q3)", s["q3"]],
                    ["Rentang antarkuartil (IQR)", s["iqr"]],
                    ["Maksimum", s["max"]],
                ],
            )
        ],
    )
    histogram = Section(
        heading="Distribusi lead time",
        paragraphs=[
            "Distribusi menceng ke kanan: sebagian besar reservasi dibuat dekat tanggal kedatangan, "
            "sebagian kecil dibuat sangat jauh hari."
            if s["mean"] > s["median"]
            else "Rata-rata tidak lebih besar dari median; distribusi tidak menceng ke kanan."
        ],
        charts=[
            Chart(
                title="Histogram lead time (20 kelas)",
                x_label="Lead time (hari, batas bawah kelas)",
                y_label="Jumlah reservasi",
                labels=[fmt(b["bin_start"], "dec1") for b in bins],
                values=[b["count"] for b in bins],
            )
        ],
        tables=[
            Table(
                title="Tabel frekuensi lead time",
                sheet="Histogram",
                columns=[
                    ("Dari (hari)", "dec1"),
                    ("Sampai (hari)", "dec1"),
                    ("Jumlah reservasi", "int"),
                    ("Persentase", "pct"),
                ],
                rows=[[b["bin_start"], b["bin_end"], b["count"], b["count"] / total if total else None] for b in bins],
            )
        ],
    )

    findings = [
        f"Median lead time {fmt(s['median'], 'dec1')} hari, rata-rata {fmt(s['mean'], 'dec1')} hari "
        f"(n = {fmt(s['sample_size'], 'int')})."
    ]
    try:
        mw_res = hypothesis.get_mann_whitney(
            df,
            _without_outcome(filters),
            hypothesis.MannWhitneyMetric.lead_time,
            hypothesis.AlternativeType.two_sided,
            ALPHA,
        )
    except HTTPException as exc:
        mw_section = Section(heading="Uji Mann-Whitney U", paragraphs=[f"Tidak dapat dihitung: {exc.detail}"])
    else:
        mw = mw_res["data"]
        c, nc = mw["groups"]["canceled"], mw["groups"]["not_canceled"]
        r = mw["effect_size"]
        if mw["decision"] == "reject H0":
            verdict = (
                f"Distribusi lead time berbeda antara reservasi batal dan tidak batal ({mw['p_value_display']}). "
                f"Median kelompok batal {fmt(c['median'], 'dec1')} hari, kelompok tidak batal "
                f"{fmt(nc['median'], 'dec1')} hari. Ukuran efek rank-biserial r = {fmt(r, 'dec3')} ({_rank_biserial_label(r)})."
            )
        else:
            verdict = (
                f"Belum cukup bukti bahwa distribusi lead time berbeda antara kedua kelompok ({mw['p_value_display']}). "
                f"Rank-biserial r = {fmt(r, 'dec3')}."
            )
        findings.append(verdict)
        mw_section = Section(
            heading="Uji Mann-Whitney U: lead time menurut status pembatalan",
            paragraphs=[
                verdict,
                "Uji Mann-Whitney membandingkan distribusi peringkat dua kelompok. Uji ini baru dapat "
                "dibaca sebagai perbedaan median jika bentuk kedua distribusi sebanding.",
                *_outcome_filter_note(filters),
            ],
            facts=[
                ("H0", "Distribusi lead time kelompok batal dan tidak batal sama"),
                ("Arah uji", "Dua sisi"),
                ("Metode", mw["method"] + (", dengan nilai kembar (ties)" if mw["has_ties"] else "")),
                ("Statistik U", fmt(mw["u_statistic"], "dec1")),
                ("p-value", mw["p_value_display"]),
                ("Rank-biserial r", f"{fmt(r, 'dec4')} ({_rank_biserial_label(r)})"),
                ("Keputusan (alpha = 0,05)", _decision(mw["decision"])),
            ],
            tables=[
                Table(
                    title="Lead time per kelompok (hari)",
                    sheet="Mann-Whitney",
                    columns=[
                        ("Kelompok", "text"),
                        ("n", "int"),
                        ("Median", "dec1"),
                        ("Q1", "dec1"),
                        ("Q3", "dec1"),
                        ("IQR", "dec1"),
                    ],
                    rows=[
                        ["Dibatalkan", c["n"], c["median"], c["q1"], c["q3"], c["iqr"]],
                        ["Tidak dibatalkan", nc["n"], nc["median"], nc["q1"], nc["q3"], nc["iqr"]],
                    ],
                    note=mw["effect_size_definition"],
                )
            ],
        )

    return Report(
        slug="analisis-lead-time",
        title="Laporan Analisis Lead Time",
        purpose="Distribusi waktu tunggu pemesanan dan perbandingannya antara reservasi batal dan tidak batal.",
        sample_size=s["sample_size"],
        filters_text=_filters_text(dist["filters_applied"]),
        generated_at=dist["generated_at"],
        key_findings=findings,
        sections=[descriptive, histogram, mw_section],
        notes=[
            OUTCOME_NOTE,
            "Statistik deskriptif dan histogram memakai seluruh filter aktif; uji Mann-Whitney mengabaikan filter status pembatalan.",
            "Ukuran efek rank-biserial: |r| < 0,1 sangat kecil; < 0,3 kecil; < 0,5 sedang; >= 0,5 besar.",
            OBSERVATIONAL_NOTE,
        ],
    )


def build_risk(df: pd.DataFrame, filters: FilterParams, lead_time: int | None) -> Report:
    if lead_time is None:
        raise HTTPException(status_code=400, detail="Parameter lead_time wajib diisi untuk laporan kalkulator risiko.")
    body = risk.RiskInput(
        hotel=filters.hotel,
        lead_time=lead_time,
        deposit_type=filters.deposit_type,
        market_segment=filters.market_segment,
    )
    res = risk.calculate_risk(df, body)
    d = res["data"]
    ci = d["wilson_ci"]
    applied = res["filters_applied"]

    findings = [
        f"Perkiraan peluang batal untuk profil ini {fmt(d['proportion'], 'pct')} "
        f"(CI 95%: {fmt(ci['ci_lower'], 'pct')} sampai {fmt(ci['ci_upper'], 'pct')}); tingkat risiko {d['risk_badge'].lower()}.",
    ]
    if d["plain_summary"]:
        findings.append(d["plain_summary"])

    return Report(
        slug="kalkulator-risiko",
        title="Laporan Kalkulator Risiko Pembatalan",
        purpose="Peluang pembatalan empiris untuk satu profil reservasi, berdasarkan reservasi historis yang mirip.",
        sample_size=d["trials"],
        filters_text=_filters_text({k: v for k, v in applied.items() if k != "lead_time_range"}),
        generated_at=res["generated_at"],
        key_findings=findings,
        sections=[
            Section(
                heading="Profil reservasi",
                facts=[
                    ("Jenis hotel", filters.hotel or "Semua"),
                    ("Jenis deposit", filters.deposit_type or "Semua"),
                    ("Segmen pasar", filters.market_segment or "Semua"),
                    ("Lead time", f"{lead_time} hari (dibandingkan dengan {applied['lead_time_range']})"),
                ],
            ),
            Section(
                heading="Hasil perhitungan",
                paragraphs=[d["low_sample_warning"]] if d["low_sample_warning"] else [],
                facts=[
                    ("Reservasi historis yang mirip (n)", fmt(d["trials"], "int")),
                    ("Di antaranya dibatalkan", fmt(d["canceled"], "int")),
                    ("Peluang batal", fmt(d["proportion"], "pct")),
                    ("Wilson CI 95%", f"{fmt(ci['ci_lower'], 'pct')} sampai {fmt(ci['ci_upper'], 'pct')}"),
                    ("Tingkat risiko", d["risk_badge"]),
                ],
            ),
        ],
        notes=[
            "Tingkat risiko: rendah jika peluang < 30%, sedang jika 30% sampai < 50%, tinggi jika >= 50%.",
            "Hasil kurang andal jika n < 30.",
            d["methodological_note"],
        ],
    )


SAMPLE_COLUMNS = [
    "hotel",
    "is_canceled",
    "lead_time",
    "arrival_date_year",
    "arrival_date_month",
    "customer_type",
    "deposit_type",
    "market_segment",
    "adr",
]


def build_dataset(request: Request, df: pd.DataFrame, filters: FilterParams) -> Report:
    filtered, applied = apply_safe_filters(df, filters, allow_is_canceled=True)
    _require_rows(len(filtered))
    export_df = filtered.drop(columns=[c for c in LEAKAGE_COLUMNS if c in filtered.columns])
    meta = dataset.get_dataset_metadata(request, df)
    m = meta["data"]

    sample_cols = [c for c in SAMPLE_COLUMNS if c in export_df.columns]
    sample = export_df[sample_cols].head(25)
    sample_rows = sample.astype(object).where(sample.notna(), None).values.tolist()

    leak_cols = [c["name"] for c in m["columns"] if c["is_leakage"]]
    missing_cols = [c for c in m["columns"] if c["missing_count"] > 0]
    findings = [
        f"{fmt(len(filtered), 'int')} dari {fmt(m['row_count'], 'int')} baris cocok dengan filter aktif.",
        f"Dataset memiliki {m['column_count']} kolom; {len(missing_cols)} kolom memiliki nilai hilang.",
        f"Kolom {', '.join(leak_cols)} ditandai sebagai outcome leakage dan tidak ikut diekspor.",
    ]

    return Report(
        slug="eksplorasi-dataset",
        title="Laporan Eksplorasi Dataset",
        purpose="Skema kolom, nilai hilang, kualitas data, dan baris data sesuai filter aktif.",
        sample_size=len(filtered),
        filters_text=_filters_text(applied),
        generated_at=meta["generated_at"],
        key_findings=findings,
        sections=[
            Section(
                heading="Skema dan nilai hilang",
                paragraphs=["Dihitung pada dataset lengkap (tanpa filter)."],
                tables=[
                    Table(
                        title="Kolom, tipe data, dan nilai hilang",
                        sheet="Skema Kolom",
                        columns=[
                            ("Kolom", "text"),
                            ("Tipe data", "text"),
                            ("Terisi", "int"),
                            ("Hilang", "int"),
                            ("% hilang", "dec2"),
                            ("Outcome leakage", "text"),
                        ],
                        rows=[
                            [
                                c["name"],
                                c["dtype"],
                                c["non_missing_count"],
                                c["missing_count"],
                                c["missing_pct"],
                                "Ya" if c["is_leakage"] else "Tidak",
                            ]
                            for c in m["columns"]
                        ],
                    )
                ],
            ),
            Section(
                heading="Kualitas data",
                tables=[
                    Table(
                        title="Indikator kualitas data (dataset lengkap)",
                        sheet="Kualitas Data",
                        columns=[("Indikator", "text"), ("Jumlah baris", "int"), ("Penanganan", "text")],
                        rows=[
                            [ANOMALY_LABELS.get(k, (k, ""))[0], v, ANOMALY_LABELS.get(k, (k, ""))[1]]
                            for k, v in m["anomalies"].items()
                        ],
                    )
                ],
            ),
            Section(
                heading="Contoh baris data",
                paragraphs=[
                    "Dua puluh lima baris pertama sesuai filter aktif, hanya kolom utama. "
                    "Semua baris dan kolom (kecuali kolom leakage) tersedia di file Excel, sheet Data."
                ],
                tables=[
                    Table(
                        title="25 baris pertama",
                        sheet="Contoh",
                        columns=[(c, "text") for c in sample_cols],
                        rows=sample_rows,
                        in_excel=False,
                    )
                ],
            ),
        ],
        notes=[OUTCOME_NOTE, LEAKAGE_NOTE, "File CSV asli tidak diubah; ekspor dibuat dari salinan di memori."],
        data_frame=export_df,
    )
